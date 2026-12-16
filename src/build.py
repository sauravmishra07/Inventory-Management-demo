"""Assemble src/*.html + src/*.js into the single-file ../index.html deliverable."""
import glob, os
here = os.path.dirname(os.path.abspath(__file__))
head = open(os.path.join(here, '00-head.html'), encoding='utf-8').read()
js = '\n'.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(here, '[0-9][0-9]-*.js'))))
assert '</script' not in js.lower()
out = head + '<script>\n' + js + '\n</script>\n</body>\n</html>\n'
open(os.path.join(here, '..', 'index.html'), 'w', encoding='utf-8').write(out)
print('index.html', len(out.splitlines()), 'lines', len(out)//1024, 'KB')
