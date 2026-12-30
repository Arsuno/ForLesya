// Run from the repository root with go run ./tools.
package main

import (
	"crypto/rand"
	"encoding/base64"
	"flag"
	"fmt"
	"html"
	"log"
	"net/url"
	"os"
	"regexp"
	"strings"
)

func check(err error) {
	if err != nil {
		log.Fatal(err)
	}
}

func read(path string) string {
	data, err := os.ReadFile(path)
	check(err)
	return string(data)
}

func main() {
	const defaultURL = "https://arsuno.github.io/ForLesya/"
	address := flag.String("url", defaultURL, "Published HTTPS address of the invitation")
	flag.Parse()
	parsed, err := url.Parse(*address)
	if err != nil || parsed.Scheme != "https" || parsed.Host == "" || parsed.User != nil || parsed.Fragment != "" {
		log.Fatal("Expected a public HTTPS address without a fragment")
	}

	check(os.MkdirAll("gift", 0700))
	const path = "gift/INVITE_KEY.txt"
	if _, err := os.Stat(path); os.IsNotExist(err) {
		random := make([]byte, 18)
		_, err = rand.Read(random)
		check(err)
		check(os.WriteFile(path, []byte(base64.RawURLEncoding.EncodeToString(random)), 0600))
	}
	key := strings.TrimSpace(read(path))
	if !regexp.MustCompile("^[A-Za-z0-9_-]{20,80}$").MatchString(key) {
		log.Fatal("Invalid INVITE_KEY")
	}

	card := strings.Replace(read("tools/card.html"), defaultURL, html.EscapeString(*address), 1)
	card = strings.Replace(card, "type=\"password\" value=\"\"", "type=\"password\" value=\""+key+"\"", 1)
	check(os.WriteFile("gift/card.html", []byte(card), 0600))

	// A single module for the Cloudflare dashboard, without requiring Node or Wrangler.
	worker := strings.Replace(read("worker/telegram.mjs"), "import \"../docs/plan.js\";", read("docs/plan.js"), 1)
	check(os.WriteFile("gift/worker.js", []byte(worker), 0600))
	fmt.Println("Ready: gift/card.html, gift/INVITE_KEY.txt, gift/worker.js")
}
