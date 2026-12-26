"""The site's "find similar" score (src/lib/similar.js), rewritten to compare thousands of perfumes at once,
and the test of how often it finds the perfume that people say smells alike."""
from itertools import combinations

import numpy as np
import pandas as pd
from scipy import sparse

LAYERS = ["top", "heart", "base", "unsorted"]
ELSEWHERE = 0.6  # what a shared note counts for when it sits in another layer, as on the site


def rarity(present):
    """How telling each note is: ln((N + 1) / (count + 0.5)), as on the site."""
    return np.log((present.shape[0] + 1) / (np.asarray(present.sum(axis=0)).ravel() + 0.5))


class Notes:
    """Which perfume lists which note, in which layer. ids gives the order of the rows."""

    def __init__(self, notes, ids):
        self.ids = np.asarray(ids)
        rows = pd.Index(self.ids).get_indexer(notes["perfume_id"])
        columns, names = pd.factorize(notes["note"], sort=True)
        shape = (len(self.ids), len(names))
        self.names = list(names)
        self.layer = {}
        for layer in LAYERS:
            here = (notes["layer"] == layer).to_numpy()
            matrix = sparse.csr_matrix((np.ones(here.sum()), (rows[here], columns[here])), shape=shape)
            matrix.data[:] = 1
            self.layer[layer] = matrix
        self.present = (sum(self.layer.values()) > 0).astype(float).tocsr()
        # "In a layer they have in common" must count once even if two layers are shared.
        # Adding single layers, taking away pairs, adding triples... does exactly that.
        parts, signs = [], []
        for size in range(1, len(LAYERS) + 1):
            for group in combinations(LAYERS, size):
                both = self.layer[group[0]]
                for layer in group[1:]:
                    both = both.multiply(self.layer[layer])
                both = sparse.csr_matrix(both)
                if both.nnz:
                    parts.append(both)
                    signs.append(1 if size % 2 else -1)
        self.parts, self.signs = parts, signs

    def score(self, rows, weights=None, elsewhere=ELSEWHERE):
        """Similarity (0 to 1) of the perfumes in rows to every perfume."""
        weights = rarity(self.present) if weights is None else weights
        weighted = self.present.multiply(weights[None, :]).tocsr()
        shared = (weighted[rows] @ self.present.T).toarray() * elsewhere
        for part, sign in zip(self.parts, self.signs):
            shared += (1 - elsewhere) * sign * (part[rows].multiply(weights[None, :]).tocsr() @ part.T).toarray()
        total = np.asarray(weighted.sum(axis=1)).ravel()
        base = np.sqrt(np.outer(total[rows], total))
        return np.divide(shared, base, out=np.zeros_like(shared), where=base > 0)


def cosine(matrix):
    length = np.sqrt(np.asarray(matrix.multiply(matrix).sum(axis=1)).ravel())
    return sparse.diags(np.divide(1, length, out=np.zeros_like(length), where=length > 0)) @ matrix


def rank_of_target(scores, rows, targets, brand):
    """Where the right answer lands (1 = first). Itself and its own brand don't compete, because the data never pairs those.
    A tie takes the middle place, so a method gains nothing from giving everything the same score."""
    line = np.arange(len(rows))
    right = scores[line, targets][:, None]
    allowed = brand[None, :] != brand[rows][:, None]
    higher = ((scores > right + 1e-9) & allowed).sum(axis=1)
    level = ((np.abs(scores - right) <= 1e-9) & allowed).sum(axis=1) - 1  # minus the answer itself
    return 1 + higher + level / 2


def hit_rate(ranks, k=10):
    return float(np.mean(np.asarray(ranks) <= k))


def resample(groups, repeats=2000, seed=7):
    """Row weights for a bootstrap that redraws whole groups (all pairs that share an answer), not single rows."""
    codes, names = pd.factorize(np.asarray(groups))
    rng = np.random.default_rng(seed)
    draws = rng.multinomial(len(names), np.full(len(names), 1 / len(names)), size=repeats)
    return draws[:, codes]


def interval(values, draws):
    """95% interval for the average of values."""
    means = (draws @ np.asarray(values, float)) / draws.sum(axis=1)
    return tuple(np.quantile(means, [0.025, 0.975]))
