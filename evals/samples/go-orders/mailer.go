package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log"
	"math/rand/v2"
	"net/http"
	"time"
)

const attempts = 3

type Mailer struct {
	URL    string
	Client *http.Client
}

func (m *Mailer) SendConfirmation(ctx context.Context, order Order) {
	body, err := json.Marshal(map[string]any{"key": fmt.Sprintf("order-%d", order.ID), "to": order.Email, "total": order.Total})
	if err != nil {
		log.Printf("confirmation of order %d: %v", order.ID, err)
		return
	}
	for attempt := range attempts {
		if err = m.post(ctx, body); err == nil {
			return
		}
		pause := time.Duration(100<<attempt)*time.Millisecond + time.Duration(rand.IntN(100))*time.Millisecond
		time.Sleep(pause)
	}
	log.Printf("confirmation of order %d: %v", order.ID, err)
}

func (m *Mailer) post(ctx context.Context, body []byte) error {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, m.URL, bytes.NewReader(body))
	if err != nil {
		return err
	}
	response, err := m.Client.Do(request)
	if err != nil {
		return err
	}
	defer response.Body.Close()
	if response.StatusCode >= 300 {
		return fmt.Errorf("mail service answered %d", response.StatusCode)
	}
	return nil
}
