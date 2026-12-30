import { createElement, type ElementType, type Key, type ReactNode } from "react";
import { Fragment, jsx as reactJsx, jsxs as reactJsxs } from "react/jsx-runtime";
import { hasTranslation, LocalizedText, Untranslated, useTranslate } from "./language";

export type { JSX } from "react/jsx-runtime";
export { Fragment };

const textAttributes = ["title", "placeholder", "aria-label", "aria-description", "alt"] as const;

function localizeChild(child: ReactNode, index?: number): ReactNode {
  if (typeof child === "string" && hasTranslation(child)) {
    return createElement(LocalizedText, { text: child, key: index });
  }
  if (Array.isArray(child)) return child.map((item, i) => localizeChild(item, i));
  return child;
}

function LocalizedElement({ type, elementProps, staticChildren }: {
  type: ElementType;
  elementProps: Record<string, unknown>;
  staticChildren: boolean;
}) {
  const t = useTranslate();
  const props = { ...elementProps };
  for (const attr of textAttributes) {
    if (typeof props[attr] === "string") props[attr] = t(props[attr] as string);
  }
  return (staticChildren ? reactJsxs : reactJsx)(type, props);
}

function render(type: ElementType, props: Record<string, unknown> | null, key: Key | undefined, staticChildren: boolean) {
  if (!props) return reactJsx(type, {}, key);
  const next = { ...props };
  if ((type === "pre" || type === "code") && "children" in next) {
    next.children = createElement(Untranslated, null, next.children as ReactNode);
  }
  if ("children" in next && type !== "textarea" && type !== "code" && type !== "pre") {
    next.children = localizeChild(next.children as ReactNode);
  }
  if (typeof type === "string" && textAttributes.some((attr) =>
    typeof next[attr] === "string" && hasTranslation(next[attr] as string)
  )) {
    return createElement(LocalizedElement, { type: type as ElementType, elementProps: next, staticChildren, key });
  }
  return (staticChildren ? reactJsxs : reactJsx)(type, next, key);
}

export function jsx(type: ElementType, props: Record<string, unknown> | null, key?: Key) {
  return render(type, props, key, false);
}

export function jsxs(type: ElementType, props: Record<string, unknown> | null, key?: Key) {
  return render(type, props, key, true);
}
