import { useEffect } from "react";

const SUFFIX = " — SkillUp";

function setMeta(name: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.name = name;
    document.head.appendChild(el);
  }
  el.content = content;
}

/**
 * Заголовок вкладки и теги для поисковиков (ТЗ 4.3, SEO): у открытых страниц свой title и description, у страниц
 * кабинета — robots noindex. Приложение одностраничное: метки ставятся скриптом, поэтому их видят только поисковики,
 * которые выполняют JavaScript; прямой запрет для остальных — в public/robots.txt.
 */
export function usePageMeta(title: string, description?: string, index = true) {
  useEffect(() => {
    const prev = document.title;
    document.title = title === "SkillUp" ? title : title + SUFFIX;
    setMeta("robots", index ? "index,follow" : "noindex,nofollow");
    if (description) setMeta("description", description);
    return () => {
      document.title = prev;
    };
  }, [title, description, index]);
}
