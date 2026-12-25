// Safari's engine: Safari itself, and every browser on an iPhone (DuckDuckGo and Chrome included)
export const WEBKIT = 'GestureEvent' in window || (/AppleWebKit/.test(navigator.userAgent) && !/Chrom(e|ium)\//.test(navigator.userAgent))
