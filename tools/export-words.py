# The 80,000 most common English words, most common first, from wordfreq
# (https://github.com/rspeer/wordfreq). Its data is CC BY-SA 4.0. tools/suggestion-lists.ts keeps the
# first ~50,000 that are real words. wordfreq is frozen, so this only needs running once.
#
# Usage: pip install wordfreq, then python3 tools/export-words.py > tools/data/words.txt
from wordfreq import top_n_list

print('\n'.join(top_n_list('en', 80000)))
