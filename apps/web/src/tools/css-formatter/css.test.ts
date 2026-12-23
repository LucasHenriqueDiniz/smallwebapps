import { describe, expect, it } from "vitest";
import { convertCss } from "@/tools/css-formatter/css";

describe("minify", () => {
  it("keeps the spaces a calc() sum needs", () => {
    expect(convertCss(".a {\n  width: calc(100% + 2rem);\n  height: calc(50vh - (1px + 2px));\n}", "minify")).toBe(
      ".a{width:calc(100% + 2rem);height:calc(50vh - (1px + 2px));}",
    );
  });

  it("does not turn a descendant's :hover into the element's own", () => {
    expect(convertCss(".nav :hover {\n  color: red;\n}", "minify")).toBe(".nav :hover{color:red;}");
  });
});

describe("format", () => {
  it("does not break a line inside a data URL, quoted or not", () => {
    expect(convertCss('.a{background:url("data:image/png;base64,iVBORw0KGgo=");color:red}', "format")).toBe(
      '.a {\n  background:url("data:image/png;base64,iVBORw0KGgo=");\n  color:red\n}',
    );
    expect(convertCss(".a{background:url(data:image/png;base64,iVBORw0KGgo=);color:red}", "format")).toBe(
      ".a {\n  background:url(data:image/png;base64,iVBORw0KGgo=);\n  color:red\n}",
    );
  });

  it("does not break a line inside a quoted string or a comment", () => {
    expect(convertCss(`.a::after{content:"{ x; y }";quotes:'}' ';'}`, "format")).toBe(
      `.a::after {\n  content:"{ x; y }";\n  quotes:'}' ';'\n}`,
    );
    expect(convertCss("/* it's; {here} */\n.a{color:red}", "format")).toBe("/* it's; {here} */\n.a {\n  color:red\n}");
  });

  it("puts each rule and declaration on its own line", () => {
    expect(convertCss("a{color:red;margin:0}\n\n\nb , i{top:0;}", "format")).toBe(
      "a {\n  color:red;\n  margin:0\n}\nb , i {\n  top:0;\n}",
    );
  });

  it.each(["  ", "    ", "\t"])("keeps what follows a comment in line with its rule, indented by %j", (indent) => {
    expect(convertCss(`a {\n${indent}/* note */\n${indent}margin: 0;\n${indent}/* end */\n}\n/* next */\n\nb{top:0}`, "format")).toBe(
      "a {\n  /* note */\n  margin: 0;\n  /* end */\n}\n/* next */\n\nb {\n  top:0\n}",
    );
  });
});
