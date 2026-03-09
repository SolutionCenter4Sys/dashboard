/**
 * Cliente Supabase falso para desenvolvimento local.
 * Implementa a mesma interface do @supabase/supabase-js em memória,
 * sem necessidade de conexão com o Supabase real.
 *
 * Ativado por VITE_USE_MOCK=true em .env.local
 */

import { store, type StoreTable } from './mockData';
import type { MockProfile } from './mockData';

// ─── Tipos de sessão ─────────────────────────────────────────────────────────

interface MockUser {
    id: string;
    email: string;
    role?: string;
}

interface MockSession {
    user: MockUser;
    access_token: string;
    refresh_token: string;
}

const SESSION_KEY = 'mock_supabase_session';

function getStoredSession(): MockSession | null {
    try {
        const raw = localStorage.getItem(SESSION_KEY);
        return raw ? (JSON.parse(raw) as MockSession) : null;
    } catch {
        return null;
    }
}

function storeSession(session: MockSession | null): void {
    if (session) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
        localStorage.removeItem(SESSION_KEY);
    }
}

// ─── Query Builder ───────────────────────────────────────────────────────────

type SupabaseResult<T> = Promise<{ data: T | null; error: { message: string } | null }>;

type Operation = 'select' | 'insert' | 'upsert' | 'update' | 'delete';

interface Filter {
    type: 'eq' | 'in';
    col: string;
    val: unknown;
}

class MockQueryBuilder<T = Record<string, unknown>> {
    private tableName: StoreTable;
    private operation: Operation = 'select';
    private insertData: unknown = null;
    private upsertData: unknown = null;
    private upsertOpts: { onConflict?: string } = {};
    private updateData: Partial<Record<string, unknown>> = {};
    private filters: Filter[] = [];
    private _orderCol = '';
    private _orderAsc = true;
    private _limit: number | null = null;
    private _single = false;

    constructor(table: StoreTable) {
        this.tableName = table;
    }

    // ── Operações ──────────────────────────────────────────────────────────

    select(_cols?: string): this {
        this.operation = 'select';
        return this;
    }

    insert(data: unknown): this {
        this.operation = 'insert';
        this.insertData = data;
        return this;
    }

    upsert(data: unknown, opts: { onConflict?: string } = {}): this {
        this.operation = 'upsert';
        this.upsertData = data;
        this.upsertOpts = opts;
        return this;
    }

    update(data: Partial<Record<string, unknown>>): this {
        this.operation = 'update';
        this.updateData = data;
        return this;
    }

    delete(): this {
        this.operation = 'delete';
        return this;
    }

    // ── Filtros ────────────────────────────────────────────────────────────

    eq(col: string, val: unknown): this {
        this.filters.push({ type: 'eq', col, val });
        return this;
    }

    in(col: string, vals: unknown[]): this {
        this.filters.push({ type: 'in', col, val: vals });
        return this;
    }

    // ── Modificadores ──────────────────────────────────────────────────────

    order(col: string, opts: { ascending?: boolean } = {}): this {
        this._orderCol = col;
        this._orderAsc = opts.ascending !== false;
        return this;
    }

    limit(n: number): this {
        this._limit = n;
        return this;
    }

    single(): this {
        this._single = true;
        return this;
    }

    // ── Execução (await / Promise.all) ────────────────────────────────────────

    then<TResult1 = { data: T | null; error: { message: string } | null }, TResult2 = never>(
        resolve?: ((value: { data: T | null; error: { message: string } | null }) => TResult1 | PromiseLike<TResult1>) | null,
        reject?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ): Promise<TResult1 | TResult2> {
        const result = this._execute() as { data: T | null; error: { message: string } | null };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return Promise.resolve(result).then(resolve as any, reject as any) as Promise<TResult1 | TResult2>;
    }

    private _applyFilters<R extends Record<string, unknown>>(rows: R[]): R[] {
        return rows.filter((row) =>
            this.filters.every((f) => {
                if (f.type === 'eq') return row[f.col] === f.val;
                if (f.type === 'in') return (f.val as unknown[]).includes(row[f.col]);
                return true;
            })
        );
    }

    private _execute(): { data: unknown; error: { message: string } | null } {
        try {
            const rows = store[this.tableName] as Record<string, unknown>[] | undefined;

            if (!rows) {
                console.warn(`[Mock] Tabela desconhecida: "${this.tableName}". Retornando vazio.`);
                return { data: this._single ? null : [], error: null };
            }

            if (this.operation === 'select') {
                let result = this._applyFilters(rows);

                if (this._orderCol) {
                    result = [...result].sort((a, b) => {
                        const av = a[this._orderCol];
                        const bv = b[this._orderCol];
                        if (av == null) return 1;
                        if (bv == null) return -1;
                        const cmp = String(av).localeCompare(String(bv));
                        return this._orderAsc ? cmp : -cmp;
                    });
                }

                if (this._limit !== null) result = result.slice(0, this._limit);
                if (this._single) return { data: result[0] ?? null, error: null };
                return { data: result, error: null };
            }

            if (this.operation === 'insert') {
                const items = Array.isArray(this.insertData) ? this.insertData : [this.insertData];
                const inserted = items.map((item) => {
                    const newItem = { id: `mock-${Date.now()}-${Math.random().toString(36).slice(2)}`, ...item as object };
                    (store[this.tableName] as Record<string, unknown>[]).push(newItem);
                    return newItem;
                });
                if (this._single) return { data: inserted[0], error: null };
                return { data: inserted, error: null };
            }

            if (this.operation === 'upsert') {
                const items = Array.isArray(this.upsertData) ? this.upsertData : [this.upsertData];
                const conflictKey = this.upsertOpts.onConflict;
                const upserted: Record<string, unknown>[] = [];

                items.forEach((item) => {
                    const itemObj = item as Record<string, unknown>;
                    let existing: Record<string, unknown> | undefined;

                    if (conflictKey) {
                        const keys = conflictKey.split(',').map((k) => k.trim());
                        existing = rows.find((r) =>
                            keys.every((k) => r[k] === itemObj[k])
                        );
                    } else {
                        existing = rows.find((r) => r['id'] === itemObj['id']);
                    }

                    if (existing) {
                        Object.assign(existing, itemObj);
                        upserted.push(existing);
                    } else {
                        const newItem = { id: `mock-${Date.now()}-${Math.random().toString(36).slice(2)}`, ...itemObj };
                        (store[this.tableName] as Record<string, unknown>[]).push(newItem);
                        upserted.push(newItem);
                    }
                });

                if (this._single) return { data: upserted[0], error: null };
                return { data: upserted, error: null };
            }

            if (this.operation === 'update') {
                const toUpdate = this._applyFilters(rows);
                toUpdate.forEach((row) => Object.assign(row, this.updateData));
                return { data: toUpdate, error: null };
            }

            if (this.operation === 'delete') {
                const toDelete = this._applyFilters(rows);
                const idsToDelete = new Set(toDelete.map((r) => r['id']));
                const tableRef = store[this.tableName] as Record<string, unknown>[];
                const remaining = tableRef.filter((r) => !idsToDelete.has(r['id']));
                // Replace the store array in-place
                tableRef.splice(0, tableRef.length, ...remaining);
                return { data: toDelete, error: null };
            }

            return { data: null, error: { message: 'Operação desconhecida' } };
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Erro desconhecido no mock';
            return { data: null, error: { message } };
        }
    }
}

// ─── Realtime no-op ──────────────────────────────────────────────────────────

const noopChannel = {
    on: () => noopChannel,
    subscribe: () => noopChannel,
    unsubscribe: () => noopChannel,
};

// ─── Mock Auth ───────────────────────────────────────────────────────────────

const authStateListeners: Array<(event: string, session: MockSession | null) => void> = [];

const mockAuth = {
    async signInWithPassword({ email, password }: { email: string; password: string }) {
        const profile = store.profiles.find(
            (p: MockProfile) => p.email === email && p._password === password
        ) as MockProfile | undefined;

        if (!profile) {
            return { data: null, error: { message: 'Credenciais inválidas. Verifique e-mail e senha.' } };
        }

        const session: MockSession = {
            user: { id: profile.id, email: profile.email, role: profile.role },
            access_token: `mock-token-${profile.id}`,
            refresh_token: `mock-refresh-${profile.id}`,
        };

        storeSession(session);
        authStateListeners.forEach((cb) => cb('SIGNED_IN', session));
        return { data: { user: session.user, session }, error: null };
    },

    async getSession() {
        const session = getStoredSession();
        return { data: { session }, error: null };
    },

    onAuthStateChange(callback: (event: string, session: MockSession | null) => void) {
        authStateListeners.push(callback);
        // Dispara imediatamente com a sessão atual
        const current = getStoredSession();
        setTimeout(() => callback(current ? 'SIGNED_IN' : 'SIGNED_OUT', current), 0);

        return {
            data: {
                subscription: {
                    unsubscribe: () => {
                        const idx = authStateListeners.indexOf(callback);
                        if (idx !== -1) authStateListeners.splice(idx, 1);
                    },
                },
            },
        };
    },

    async signOut() {
        storeSession(null);
        authStateListeners.forEach((cb) => cb('SIGNED_OUT', null));
        return { error: null };
    },

    async updateUser(_payload: { password?: string; email?: string }) {
        // no-op: sem validação real no mock
        return { data: { user: getStoredSession()?.user ?? null }, error: null };
    },
};

// ─── Factory ─────────────────────────────────────────────────────────────────

export function createMockSupabaseClient() {
    return {
        auth: mockAuth,
        from<T = Record<string, unknown>>(table: string) {
            return new MockQueryBuilder<T>(table as StoreTable);
        },
        channel(_name: string) {
            return noopChannel;
        },
        removeChannel(_channel: unknown) {
            // no-op: mock não mantém canais ativos
            return Promise.resolve('ok' as const);
        },
    } as unknown as import('@supabase/supabase-js').SupabaseClient;
}
