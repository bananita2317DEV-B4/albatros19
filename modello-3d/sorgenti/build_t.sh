#!/bin/bash
# uso: build_t.sh out.html js1 js2 ...
cd "$(dirname "$0")"
out=$1; shift
{ echo '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'
  cat head.html
  echo '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
  for f in "$@"; do echo '<script>'; cat "$f"; echo '</script>'; done
  echo '</body></html>'; } > "$out"
