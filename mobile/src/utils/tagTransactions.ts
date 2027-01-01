interface TagLink {
    transaction_id: string;
    tag_id: string;
}

interface TaggedTransaction {
    id: string;
    date: string;
    tag_id?: string | null;
}

export function replaceTagSelection<T extends { is_event?: boolean | null }>(
    current: T[],
    selected: T[],
    isEvent: boolean,
): T[] {
    return [...current.filter(tag => !!tag.is_event !== isEvent), ...selected];
}

export function groupTransactionsByTag<T extends TaggedTransaction>(
    transactions: T[],
    links: TagLink[],
    tagIds: string[],
): Map<string, T[]> {
    const groups = new Map(tagIds.map(id => [id, new Map<string, T>()]));
    const byId = new Map(transactions.map(transaction => [transaction.id, transaction]));

    transactions.forEach(transaction => {
        if (transaction.tag_id) groups.get(transaction.tag_id)?.set(transaction.id, transaction);
    });
    links.forEach(link => {
        const transaction = byId.get(link.transaction_id);
        if (transaction) groups.get(link.tag_id)?.set(transaction.id, transaction);
    });

    return new Map([...groups].map(([id, entries]) => [
        id,
        [...entries.values()].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    ]));
}
