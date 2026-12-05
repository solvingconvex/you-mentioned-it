Write /workspace/found.json with exactly these fields:

{
  "possible_today": true or false,
  "match": "exact" or "closest",
  "kind": "go", "send", "book" or "make",
  "headline": "one plain sentence of 12 words at most, without the address, hours or price",
  "where": { "name": "the short name people use", "address": "", "maps_query": "", "phone": "" },
  "closes_at": "19:00",
  "price": "S$2.40 each",
  "if_not_today": "what has to change",
  "claims": [{ "id": "exists", "claim": "", "url": "https://" }]
}

Leave out "where", "closes_at", "price" and "if_not_today" when they don't apply.
When kind is "go" and it's possible today, claims must include the ids "exists" and "open_today".
Each claim is one fact a reader could check on the page at its url.

The wish:
