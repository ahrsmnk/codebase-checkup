package main

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"strings"
)

type shopKey struct{}

func hashToken(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

func requireShop(store *Store, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		token, found := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if !found {
			http.Error(w, "sign in", http.StatusUnauthorized)
			return
		}
		shop, err := store.ShopByToken(r.Context(), hashToken(token))
		if err != nil {
			http.Error(w, "sign in", http.StatusUnauthorized)
			return
		}
		next(w, r.WithContext(context.WithValue(r.Context(), shopKey{}, shop)))
	}
}

func shopOf(r *http.Request) Shop {
	return r.Context().Value(shopKey{}).(Shop)
}
