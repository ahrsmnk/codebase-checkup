package main

import (
	"log"
	"net/http"
	"os"
)

func main() {
	store, err := OpenStore("orders.db")
	if err != nil {
		log.Fatal(err)
	}
	mailer := &Mailer{URL: os.Getenv("MAIL_URL"), Client: &http.Client{}}
	log.Fatal(http.ListenAndServe(":8080", Routes(store, mailer)))
}
