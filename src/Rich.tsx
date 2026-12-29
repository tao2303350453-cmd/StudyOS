import Markdown from "react-markdown";
import gfm from "remark-gfm";
import math from "remark-math";
import katex from "rehype-katex";
import "katex/dist/katex.min.css";
import hl from "highlight.js/lib/core";
import python from "highlight.js/lib/languages/python";
import cpp from "highlight.js/lib/languages/cpp";
import js from "highlight.js/lib/languages/javascript";
import "highlight.js/styles/github-dark.css";
import type { Question } from "./model";
hl.registerLanguage("python", python);
hl.registerLanguage("cpp", cpp);
hl.registerLanguage("javascript", js);
export function Code({ value, lang }: { value: string; lang: string }) {
  const language = hl.getLanguage(lang) ? lang : "python";
  return (
    <pre className="hljs">
      {value.split("\n").map((l, j) => (
        <div key={j}>
          <span className="lineNum">{j + 1}</span>
          <code
            dangerouslySetInnerHTML={{
              __html: hl.highlight(l, { language }).value,
            }}
          />
        </div>
      ))}
    </pre>
  );
}
export function Rich({ text }: { text: string }) {
  return (
    <div className="rich">
      <Markdown
        remarkPlugins={[gfm, math]}
        rehypePlugins={[katex]}
        components={{
          table: (props) => (
            <div className="wide">
              <table {...props} />
            </div>
          ),
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children }) =>
            className?.includes("language-") ? (
              <Code
                lang={className.split("-")[1]}
                value={String(children).trimEnd()}
              />
            ) : (
              <code>{children}</code>
            ),
        }}
      >
        {text}
      </Markdown>
    </div>
  );
}
export function Prompt({ q }: { q: Question }) {
  return (
    <>
      {q.passage && <Rich text={q.passage} />}
      <Rich text={q.stem} />
      {q.image && <img alt="题目插图" src={q.image} />}
      {q.formula && <Rich text={"$$\n" + q.formula + "\n$$"} />}
      {q.code && <Code value={q.code} lang={q.language} />}
    </>
  );
}
