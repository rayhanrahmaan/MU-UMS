/** Reads the token from a link such as https://example.com/attend#t=TOKEN, or from its hash alone. */
export const findToken = (link: string) => /#t=([\w-]+\.[\w-]+)$/.exec(link)?.[1] ?? null;
