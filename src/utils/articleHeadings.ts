/** Keep the document title as the single H1 while retaining the original
 * presentation and table-of-contents targets of imported headings. */
export function addHeadingIds(html: string, toc: { id: string }[]): string {
    let index = 0;
    return html.replace(/<(h[1-4])\b([^>]*)>([\s\S]*?)<\/\1>/gi, (_, tag, attrs, inner) => {
        const hasTitle = inner.replace(/<[^>]*>/g, "").trim();
        const target = hasTitle && toc[index++];
        const attributes = target
            ? attrs.replace(/\s+id="[^"]*"/gi, "") + ' id="' + target.id + '"'
            : attrs;
        if (tag.toLowerCase() === "h1") {
            return '<h2 data-article-heading' + attributes + '>' + inner + '</h2>';
        }
        return '<' + tag + attributes + '>' + inner + '</' + tag + '>';
    });
}
