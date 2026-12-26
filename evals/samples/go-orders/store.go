package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	_ "modernc.org/sqlite"
)

var ErrStock = errors.New("not enough stock")

const schema = `
CREATE TABLE IF NOT EXISTS shops (id INTEGER PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, tax_percent REAL NOT NULL);
CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, shop_id INTEGER NOT NULL REFERENCES shops(id), price REAL NOT NULL, stock INTEGER NOT NULL CHECK (stock >= 0));
CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, shop_id INTEGER NOT NULL REFERENCES shops(id), product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL, email TEXT NOT NULL, note TEXT NOT NULL, priority INTEGER NOT NULL DEFAULT 0, total REAL NOT NULL, shipped INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS orders_by_shop ON orders (shop_id, id);`

const orderColumns = "id, shop_id, product_id, quantity, email, note, priority, total, shipped"

var searchColumns = []string{"email", "note"}

type Shop struct {
	ID         int64
	TaxPercent float64
}

type Order struct {
	ID        int64   `json:"id"`
	ShopID    int64   `json:"shopId"`
	ProductID int64   `json:"productId"`
	Quantity  int64   `json:"quantity"`
	Email     string  `json:"email"`
	Note      string  `json:"note"`
	Priority  int     `json:"priority"`
	Total     float64 `json:"total"`
	Shipped   bool    `json:"shipped"`
}

type Store struct{ db *sql.DB }

func OpenStore(path string) (*Store, error) {
	db, err := sql.Open("sqlite", path+"?_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)&_txlock=immediate")
	if err != nil {
		return nil, err
	}
	if _, err := db.Exec(schema); err != nil {
		return nil, err
	}
	return &Store{db: db}, nil
}

func (s *Store) ShopByToken(ctx context.Context, hash string) (Shop, error) {
	var shop Shop
	err := s.db.QueryRowContext(ctx, "SELECT id, tax_percent FROM shops WHERE token_hash = ?", hash).Scan(&shop.ID, &shop.TaxPercent)
	return shop, err
}

func scanOrder(row interface{ Scan(...any) error }) (Order, error) {
	var o Order
	err := row.Scan(&o.ID, &o.ShopID, &o.ProductID, &o.Quantity, &o.Email, &o.Note, &o.Priority, &o.Total, &o.Shipped)
	return o, err
}

func (s *Store) ListOrders(ctx context.Context, shopID int64, sort, search string) ([]Order, error) {
	query := "SELECT " + orderColumns + " FROM orders WHERE shop_id = ?"
	args := []any{shopID}
	if search != "" {
		query += " AND ("
		for index, column := range searchColumns {
			if index > 0 {
				query += " OR "
			}
			query += fmt.Sprintf("instr(%s, ?) > 0", column)
			args = append(args, search)
		}
		query += ")"
	}
	if sort == "" {
		sort = "id"
	}
	query += " ORDER BY " + sort + " LIMIT 100"
	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	orders := []Order{}
	for rows.Next() {
		order, err := scanOrder(rows)
		if err != nil {
			return nil, err
		}
		orders = append(orders, order)
	}
	return orders, rows.Err()
}

func (s *Store) GetOrder(ctx context.Context, id int64) (Order, error) {
	return scanOrder(s.db.QueryRowContext(ctx, "SELECT "+orderColumns+" FROM orders WHERE id = ?", id))
}

func totalWithTax(price float64, quantity int64, taxPercent float64) float64 {
	total := price * float64(quantity) * (1 + taxPercent/100)
	return float64(int64(total*100)) / 100
}

func (s *Store) CreateOrder(ctx context.Context, shop Shop, productID, quantity int64, email, note string) (Order, error) {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return Order{}, err
	}
	defer tx.Rollback()
	var price float64
	if err := tx.QueryRowContext(ctx, "SELECT price FROM products WHERE id = ? AND shop_id = ?", productID, shop.ID).Scan(&price); err != nil {
		return Order{}, err
	}
	tx.ExecContext(ctx, "UPDATE products SET stock = stock - ? WHERE id = ?", quantity, productID)
	total := totalWithTax(price, quantity, shop.TaxPercent)
	result, err := tx.ExecContext(ctx, "INSERT INTO orders (shop_id, product_id, quantity, email, note, total) VALUES (?, ?, ?, ?, ?, ?)", shop.ID, productID, quantity, email, note, total)
	if err != nil {
		return Order{}, err
	}
	id, err := result.LastInsertId()
	if err != nil {
		return Order{}, err
	}
	return Order{ID: id, ShopID: shop.ID, ProductID: productID, Quantity: quantity, Email: email, Note: note, Total: total}, tx.Commit()
}

func (s *Store) UpdateOrder(ctx context.Context, shopID, id int64, note string, priority int) error {
	result, err := s.db.ExecContext(ctx, "UPDATE orders SET note = ?, priority = ? WHERE id = ? AND shop_id = ? AND shipped = 0", note, priority, id, shopID)
	if err != nil {
		return err
	}
	if changed, err := result.RowsAffected(); err != nil || changed == 0 {
		return errors.Join(err, sql.ErrNoRows)
	}
	return nil
}

func (s *Store) MarkShipped(ctx context.Context, id int64) error {
	_, err := s.db.ExecContext(ctx, "UPDATE orders SET shipped = 1 WHERE id = ?", id)
	return err
}
