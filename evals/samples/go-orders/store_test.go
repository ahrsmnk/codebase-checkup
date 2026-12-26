package main

import (
	"path/filepath"
	"testing"
)

func testStore(t *testing.T) *Store {
	t.Helper()
	store, err := OpenStore(filepath.Join(t.TempDir(), "orders.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { store.db.Close() })
	if _, err := store.db.Exec("INSERT INTO shops VALUES (1, ?, 20), (2, ?, 0); INSERT INTO products VALUES (1, 1, 10, 5), (2, 2, 3, 5)", hashToken("one"), hashToken("two")); err != nil {
		t.Fatal(err)
	}
	return store
}

func TestCreateOrder(t *testing.T) {
	store := testStore(t)
	order, err := store.CreateOrder(t.Context(), Shop{ID: 1, TaxPercent: 20}, 1, 2, "a@example.com", "")
	if err != nil || order.Total != 24 {
		t.Fatalf("got %v, %v", order, err)
	}
	orders, err := store.ListOrders(t.Context(), 1, "", "")
	if err != nil || len(orders) != 1 {
		t.Fatalf("got %v, %v", orders, err)
	}
}
