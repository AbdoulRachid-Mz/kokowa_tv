import { cleanHtml } from "@/lib/sanitize-html";
import { cn } from "@/lib/utils";

const STYLES = cn(
  "space-y-4 break-words leading-relaxed sm:text-lg sm:leading-relaxed",
  "[&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-bold sm:[&_h2]:text-2xl [&_h3]:pt-2 [&_h3]:text-lg [&_h3]:font-semibold sm:[&_h3]:text-xl [&_h4]:font-semibold",
  "[&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6",
  "[&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground",
  "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4",
  "[&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl [&_video]:max-w-full [&_iframe]:aspect-video [&_iframe]:h-auto [&_iframe]:w-full",
  "[&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:p-2",
);

const LIST_ITEM = /^[-*] /;

/** Texte simple : lignes vides entre paragraphes, « # », « - » et « > » en début de ligne. */
function PlainText({ text }: { text: string }) {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((block, index) => {
      const heading = /^(#{1,3}) (.+)$/.exec(block);
      if (heading) {
        const Tag = (["h2", "h3", "h4"] as const)[heading[1].length - 1];
        return <Tag key={index}>{heading[2]}</Tag>;
      }
      if (block.startsWith("> ")) return <blockquote key={index}>{block.replace(/^> /gm, "")}</blockquote>;

      const lines = block.split("\n");
      const items = lines.filter((line) => LIST_ITEM.test(line));
      if (items.length === 0) return <p key={index} className="whitespace-pre-line">{block}</p>;

      const intro = lines.filter((line) => !LIST_ITEM.test(line)).join("\n");
      return (
        <div key={index} className="space-y-2">
          {intro && <p className="whitespace-pre-line">{intro}</p>}
          <ul>
            {items.map((item, position) => (
              <li key={position}>{item.slice(2)}</li>
            ))}
          </ul>
        </div>
      );
    });
}

export function ArticleBody({ content }: { content: string }) {
  if (/<\/?[a-z][^>]*>/i.test(content)) {
    return <div className={STYLES} dangerouslySetInnerHTML={{ __html: cleanHtml(content) }} />;
  }
  return (
    <div className={STYLES}>
      <PlainText text={content} />
    </div>
  );
}
