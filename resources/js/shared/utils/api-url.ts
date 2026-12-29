export function buildApiUrl(
    template: string,
    params: Record<string, string | number> = {},
): string {
    const usedParams = new Set<string>();
    const url = template.replace(
        /:([A-Za-z][A-Za-z0-9_]*)/g,
        (placeholder, name: string) => {
            const value = params[name];

            if (value === undefined) {
                throw new Error(
                    `Missing path parameter "${name}" for "${template}"`,
                );
            }

            usedParams.add(name);

            return encodeURIComponent(String(value));
        },
    );

    const unusedParams = Object.keys(params).filter(
        (name) => !usedParams.has(name),
    );

    if (unusedParams.length > 0) {
        throw new Error(
            `Unexpected path parameter(s) for "${template}": ${unusedParams.join(', ')}`,
        );
    }

    return url;
}

export function matchesApiPath(template: string, url: string): boolean {
    const templateSegments = template.split('/').filter(Boolean);
    const urlSegments = new URL(url, 'http://localhost').pathname
        .split('/')
        .filter(Boolean);

    return (
        templateSegments.length === urlSegments.length &&
        templateSegments.every(
            (segment, index) =>
                segment.startsWith(':') || segment === urlSegments[index],
        )
    );
}
