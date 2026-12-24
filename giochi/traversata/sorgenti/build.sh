#!/bin/bash
cd "$(dirname "$0")"
{ cat head.html; echo '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'; echo '<script>'; cat g1.js g2.js g3.js g4.js; echo '</script>'; } > rotta.html
wc -c rotta.html
