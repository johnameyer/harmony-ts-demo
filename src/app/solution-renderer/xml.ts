/** Attribute values; `undefined` leaves the attribute out. */
export type XmlAttributes = Record<string, string | number | undefined>;

export type XmlChild = string | XmlElement;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

function escape(text: string) {
  return text.replace(/[&<>"]/g, char => ESCAPES[char]);
}

export class XmlElement {
  constructor(readonly name: string, readonly attributes: XmlAttributes, readonly children: XmlChild[]) {}

  toString(): string {
    const attributes = Object.entries(this.attributes)
      .filter(([ , value ]) => value !== undefined)
      .map(([ key, value ]) => ` ${key}="${escape(String(value))}"`)
      .join('');
    const content = this.children.map(child => typeof child === 'string' ? escape(child) : child.toString()).join('');
    return content ? `<${this.name}${attributes}>${content}</${this.name}>` : `<${this.name}${attributes}/>`;
  }
}

/** Builds an XML element, escaping attribute values and text. */
export function el(name: string, attributes: XmlAttributes = {}, ...children: XmlChild[]) {
  return new XmlElement(name, attributes, children);
}
