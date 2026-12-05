#!/bin/sh
# Monthly English Wikipedia pageviews, from Wikimedia's pageview_complete dump: one line per
# article title with 1,000+ views that month, as "title<TAB>views<TAB>views on phones".
# rank-titles.ts turns two months of these into tools/data/titles.txt.
#
# Usage: tools/fetch-titles.sh 2026-10 > enwiki-2026-10.tsv
#
# Each dump is about 6 GB of bzip2. It streams through bzcat, so nothing big lands on disk.
# The dump is sorted by wiki, so the download stops once it's past en.wikipedia, about halfway.
# Takes 15-30 minutes, depending on the connection.
set -e
month=$1
year=${month%-*}
curl -sfL "https://dumps.wikimedia.org/other/pageview_complete/monthly/$year/$month/pageviews-$(echo "$month" | tr -d -)-user.bz2" |
  bzcat 2>/dev/null |
  # Columns: wiki, title, page id, access method, views that month, views by day. A title has
  # one line per access method (desktop, mobile web, app), and they come together.
  LC_ALL=C awk '
    $1 != "en.wikipedia" { if (seen) exit; next }
    { seen = 1; if ($2 != title) { if (views >= 1000) print title "\t" views "\t" phone; title = $2; views = phone = 0 }
      views += $5; if ($4 != "desktop") phone += $5 }
    END { if (views >= 1000) print title "\t" views "\t" phone }'
