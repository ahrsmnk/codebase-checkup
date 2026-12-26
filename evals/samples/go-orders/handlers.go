package main

import (
	"database/sql"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
)

const maxBody = 64 << 10

func Routes(store *Store, mailer *Mailer) http.Handler {
	api := &API{store: store, mailer: mailer}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusNoContent) })
	mux.HandleFunc("GET /orders", requireShop(store, api.listOrders))
	mux.HandleFunc("POST /orders", requireShop(store, api.createOrder))
	mux.HandleFunc("GET /orders/{id}", requireShop(store, api.getOrder))
	mux.HandleFunc("PATCH /orders/{id}", requireShop(store, api.updateOrder))
	mux.HandleFunc("POST /orders/{id}/ship", requireShop(store, api.shipOrder))
	return http.MaxBytesHandler(mux, maxBody)
}

type API struct {
	store  *Store
	mailer *Mailer
}

func writeJSON(w http.ResponseWriter, value any) {
	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(value); err != nil {
		log.Printf("write answer: %v", err)
	}
}

func fail(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, sql.ErrNoRows):
		http.Error(w, "not found", http.StatusNotFound)
	case errors.Is(err, ErrStock):
		http.Error(w, "not enough stock", http.StatusConflict)
	default:
		log.Printf("request failed: %v", err)
		http.Error(w, "internal error", http.StatusInternalServerError)
	}
}

func orderID(r *http.Request) int64 {
	id, _ := strconv.ParseInt(r.PathValue("id"), 10, 64)
	return id
}

func (a *API) listOrders(w http.ResponseWriter, r *http.Request) {
	orders, err := a.store.ListOrders(r.Context(), shopOf(r).ID, r.URL.Query().Get("sort"), r.URL.Query().Get("search"))
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, orders)
}

func (a *API) createOrder(w http.ResponseWriter, r *http.Request) {
	var input struct {
		ProductID int64  `json:"productId"`
		Quantity  int64  `json:"quantity"`
		Email     string `json:"email"`
		Note      string `json:"note"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil || input.Quantity < 1 || input.Quantity > 1000 || input.Email == "" {
		http.Error(w, "wrong order", http.StatusBadRequest)
		return
	}
	order, err := a.store.CreateOrder(r.Context(), shopOf(r), input.ProductID, input.Quantity, input.Email, input.Note)
	if err != nil {
		fail(w, err)
		return
	}
	go a.mailer.SendConfirmation(r.Context(), order)
	writeJSON(w, order)
}

func (a *API) getOrder(w http.ResponseWriter, r *http.Request) {
	order, err := a.store.GetOrder(r.Context(), orderID(r))
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, order)
}

func (a *API) updateOrder(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Note     string `json:"note"`
		Priority int    `json:"priority"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		http.Error(w, "wrong body", http.StatusBadRequest)
		return
	}
	if err := a.store.UpdateOrder(r.Context(), shopOf(r).ID, orderID(r), input.Note, input.Priority); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) shipOrder(w http.ResponseWriter, r *http.Request) {
	order, err := a.store.GetOrder(r.Context(), orderID(r))
	if err != nil {
		fail(w, err)
		return
	}
	if order.ShopID != shopOf(r).ID {
		http.Error(w, "not found", http.StatusNotFound)
	}
	if err := a.store.MarkShipped(r.Context(), order.ID); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
