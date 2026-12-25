import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccountBalances } from '../src/lib/accounts';
import { getSmartBudget } from '../src/lib/budgeting';
import { escapeCell, parseBackupJSON } from '../src/lib/csv';
import { filterTransactions, getBudgetStatus, getCategoryBreakdown, getSavingsRate, getSummary } from '../src/lib/finance';
import { forecastMonth } from '../src/lib/forecast';
import { _internals } from '../src/lib/receiptOcr';

const today = new Date(2026, 5, 10, 12); // 10 June 2026
const tx = (type, amount, extra = {}) => ({ type, amount, date: '2026-06-05', category: 'Food', note: '', ...extra });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(today);
});
afterEach(() => vi.useRealTimers());

describe('balances', () => {
  it('ignores transfers in the income and expense summary', () => {
    expect(getSummary([tx('income', 1000), tx('expense', 300), tx('transfer', 500)])).toEqual({
      income: 1000, expense: 300, balance: 700,
    });
  });

  it('moves money between accounts without changing net worth', () => {
    const accounts = [{ id: 'cash', initialBalance: 100 }, { id: 'bank', initialBalance: 900 }];
    const { balances, netWorth } = getAccountBalances(accounts, [
      tx('transfer', 200, { accountId: 'bank', toAccountId: 'cash' }),
    ]);
    expect(balances.map((a) => a.balance)).toEqual([300, 700]);
    expect(netWorth).toBe(1000);
  });

  it('reports a savings rate of 0 without income', () => {
    expect(getSavingsRate([tx('expense', 50)])).toBe(0);
    expect(getSavingsRate([tx('income', 200), tx('expense', 50)])).toBe(75);
  });
});

describe('budgets', () => {
  it('counts only this month and flags overspending', () => {
    const [food] = getBudgetStatus([tx('expense', 150), tx('expense', 999, { date: '2026-05-31' })], { Food: 100 });
    expect(food).toMatchObject({ spent: 150, remaining: -50, pct: 100, rawPct: 150, over: true });
  });

  it('spreads what is left over the remaining days', () => {
    const budget = getSmartBudget([tx('expense', 100)], { Food: 300 }, today);
    expect(budget.daysLeft).toBe(20);
    expect(budget.safeToSpendPerDay).toBe(10);
  });

  it('never suggests a negative daily amount', () => {
    expect(getSmartBudget([tx('expense', 500)], { Food: 300 }, today).safeToSpendPerDay).toBe(0);
  });
});

describe('forecast', () => {
  it('projects the daily burn over the rest of the month', () => {
    const f = forecastMonth([tx('income', 1000), tx('expense', 100)], [], today);
    expect(f.dailyBurn).toBe(10);
    expect(f.daysLeft).toBe(20);
    expect(f.projectedNet).toBe(700);
  });
});

describe('lists and files', () => {
  it('sums expenses per category, largest first', () => {
    expect(getCategoryBreakdown([tx('expense', 10), tx('expense', 90, { category: 'Rent' }), tx('expense', 5)])).toEqual([
      { cat: 'Rent', total: 90 }, { cat: 'Food', total: 15 },
    ]);
  });

  it('filters by text and sorts by amount', () => {
    const list = [tx('expense', 1, { note: 'kopi' }), tx('expense', 5, { note: 'Kopi susu' }), tx('expense', 9)];
    expect(filterTransactions(list, { query: 'kopi', sort: 'amount-desc' }).map((t) => t.amount)).toEqual([5, 1]);
  });

  it('neutralises spreadsheet formulas in CSV cells', () => {
    expect(escapeCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(escapeCell(-5)).toBe('-5');
  });

  it('rejects a backup without transactions', () => {
    expect(() => parseBackupJSON('{}')).toThrow('transactions');
  });

  it('reads Indonesian receipt totals', () => {
    expect(_internals.findTotal('SUBTOTAL 140.000\nTOTAL 152.000')).toBe(152000);
    expect(_internals.findDate('Tgl 07-06-26')).toBe('2026-06-07');
  });
});
