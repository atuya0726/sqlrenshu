// 複数のページで同じ形になる構造化データ。

export type Faq = { question: string; answer: string };

export function faqJsonLd(faqs: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })),
  };
}

/** 先頭の「ホーム」は自動で付ける。trail は [表示名, パス] を上の階層から並べる。 */
export function breadcrumbJsonLd(site: URL | undefined, trail: [name: string, path: string][]) {
  const items: [string, string][] = [['ホーム', '/'], ...trail];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: new URL(path, site) })),
  };
}
