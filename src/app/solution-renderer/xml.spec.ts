import { el } from './xml';

describe('el', () => {
  it('self-closes empty elements', () => {
    expect(el('title').toString()).toBe('<title/>');
  });

  it('nests children in order', () => {
    expect(el('staff', { n: 1 }, el('layer', { n: 1 }), el('layer', { n: 2 })).toString())
      .toBe('<staff n="1"><layer n="1"/><layer n="2"/></staff>');
  });

  it('leaves out undefined attributes', () => {
    expect(el('note', { pname: 'c', accid: undefined }).toString()).toBe('<note pname="c"/>');
  });

  it('escapes text and attribute values', () => {
    expect(el('harm', { label: 'a "b" & c' }, '<i> & ii').toString())
      .toBe('<harm label="a &quot;b&quot; &amp; c">&lt;i&gt; &amp; ii</harm>');
  });
});
