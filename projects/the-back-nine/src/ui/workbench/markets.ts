/**
 * The markets a page can draw one future in, by id. This file imports nothing, so `../copy` can take the type: the words
 * for each one are `marketName`, there.
 */
export const MARKET_VIEWS = ['steady', 'rough', 'strong', 'flat', 'crash'] as const
export type MarketView = (typeof MARKET_VIEWS)[number]
