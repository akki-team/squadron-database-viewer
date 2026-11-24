import assert from 'node:assert/strict'
import { bind, params, split, statementAt } from './split.js'

const texts = (s, d) => split(s, d).map((x) => x.text)

assert.deepEqual(texts('select 1; select 2;'), ['select 1', 'select 2'])
assert.deepEqual(texts("select ';' as a; select 'it''s;'"), ["select ';' as a", "select 'it''s;'"])
assert.deepEqual(texts('select "a;b" from t; -- note; here\nselect 3'), ['select "a;b" from t', '-- note; here\nselect 3'])
assert.deepEqual(texts('/* a; b */ select 1; /* only a comment */; -- and this\n'), ['/* a; b */ select 1'])
assert.deepEqual(texts('create function f() returns int as $$ begin return 1; end $$ language plpgsql; select f()'), ['create function f() returns int as $$ begin return 1; end $$ language plpgsql', 'select f()'])
assert.deepEqual(texts('do $body$ begin perform 1; end $body$; select 2'), ['do $body$ begin perform 1; end $body$', 'select 2'])
assert.deepEqual(texts("select 'a\\'; b'; select 2", 'mysql'), ["select 'a\\'; b'", 'select 2'])
assert.deepEqual(texts("select 'a\\'; select 2", 'postgresql'), ["select 'a\\'", 'select 2'])
assert.deepEqual(texts('select `a;b` from t # c;\n; select 2', 'mysql'), ['select `a;b` from t # c;', 'select 2'])
assert.deepEqual(texts('  \n '), [])

const script = 'select 1;\nselect 2;\n\nselect 3'
const at = (pos) => statementAt(split(script), pos)?.text
assert.equal(at(0), 'select 1')
assert.equal(at(9), 'select 1')
assert.equal(at(12), 'select 2')
assert.equal(at(script.length), 'select 3')
assert.equal(statementAt(split('select 1;   '), 12).text, 'select 1')
assert.equal(statementAt([], 0), null)

const plsql = 'create or replace procedure p as\nbegin\n  null;\n  dbms_output.put_line(1);\nend;\n/\nselect 1 from dual;\nbegin x; end;\n/'
assert.deepEqual(texts(plsql, 'oracle'), ['create or replace procedure p as\nbegin\n  null;\n  dbms_output.put_line(1);\nend;', 'select 1 from dual', 'begin x; end;'])
assert.deepEqual(texts('select 1\nGO\ncreate procedure p as\nbegin\n  select 1;\n  select 2;\nend\ngo\nselect 3;', 'sqlserver'), ['select 1', 'create procedure p as\nbegin\n  select 1;\n  select 2;\nend', 'select 3'])
assert.deepEqual(texts('select 1; select 2', 'sqlserver'), ['select 1', 'select 2'])

const names = (s, d) => params(s, d).map((p) => p.name)
assert.deepEqual(names("select * from t where a = :id and b = ':no' and c::text = :name -- :not\n and d[1:n] = :x"), ['id', 'name', 'x'])
assert.deepEqual(names('set @a := 1; select :v', 'mysql'), ['v'])
const b = bind('select * from t where id = :id and x = :id', 'postgresql', { id: '42' })
assert.equal(b.text, 'select * from t where id = 42 and x = 42')
assert.equal(b.back(b.text.indexOf('x =')), 'select * from t where id = :id and x = :id'.indexOf('x ='))
assert.equal(bind('select :a', 'postgresql', {}).text, 'select NULL')

console.log('split: ok')
