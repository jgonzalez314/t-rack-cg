import { beforeEach, describe, expect, it } from "vitest";
import {
  LocalStore,
  LocalStoreError,
  STORAGE_KEY,
  cardMatches,
  type Change,
  type KeyValueStorage,
} from "./local-store";

function memoryStorage(): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
  };
}

let storage: ReturnType<typeof memoryStorage>;
let store: LocalStore;
let folderId: string;

beforeEach(() => {
  storage = memoryStorage();
  let n = 0;
  store = new LocalStore(
    storage,
    () => new Date("2026-11-10T00:00:00Z"),
    () => `id-${++n}`,
  );
  folderId = store.createFolder({ name: "Binder" }).id;
});

const raw = (condition: "NM" | "LP" | "MP" = "LP") =>
  ({
    type: "raw",
    folder_id: folderId,
    name: "Charizard",
    card_number: "4/102",
    condition,
  }) as const;

describe("editing a card entry", () => {
  it("edits every field and keeps its buys and sells", () => {
    const other = store.createFolder({ name: "Trade binder" });
    const card = store.addCard(raw("LP"));
    store.addPurchase({
      card_id: card.id,
      buy_date: "2026-01-01",
      buy_price: 100,
      buy_percentage: 80,
      quantity: 2,
    });
    const edited = store.updateCard(card.id, {
      name: " Charizard Holo ",
      card_number: "4/102a",
      condition: "NM",
      folder_id: other.id,
    });
    expect(edited).toMatchObject({
      id: card.id,
      name: "Charizard Holo",
      card_number: "4/102a",
      condition: "NM",
      folder_id: other.id,
    });
    expect(store.listCardSummaries(folderId)).toHaveLength(0);
    expect(store.listCardSummaries(other.id)[0].quantity_owned).toBe(2);
  });

  it("turns a raw card into a slab and back", () => {
    const card = store.addCard(raw("LP"));
    const slab = store.updateCard(card.id, {
      type: "slab",
      grading_company: "PSA",
      grade: 9,
      cert_number: " 555 ",
    });
    expect(slab).toMatchObject({
      type: "slab",
      condition: null,
      grading_company: "PSA",
      grade: 9,
      cert_number: "555",
    });
    expect(() => store.updateCard(card.id, { grade: 11 })).toThrow(/Grade/);
    const back = store.updateCard(card.id, { type: "raw", condition: "MP" });
    expect(back).toMatchObject({
      type: "raw",
      condition: "MP",
      grading_company: null,
      grade: null,
      cert_number: null,
    });
  });

  it("refuses an edit that copies another entry in the folder", () => {
    store.addCard(raw("NM"));
    const lp = store.addCard(raw("LP"));
    expect(() => store.updateCard(lp.id, { condition: "NM" })).toThrow(
      /already has this card/,
    );
    expect(() => store.updateCard(lp.id, { name: " " })).toThrow(/required/);
    expect(store.listCardSummaries(folderId).map((c) => c.condition)).toEqual(
      expect.arrayContaining(["NM", "LP"]),
    );
  });

  it("edits a buy and a sell", () => {
    const card = store.addCard(raw());
    const buy = store.addPurchase({
      card_id: card.id,
      buy_date: "2026-01-01",
      buy_price: 100,
      buy_percentage: 80,
      quantity: 2,
    });
    const sale = store.addSale({
      card_id: card.id,
      sell_date: "2026-02-01",
      sell_price: 150,
      sell_percentage: 90,
      sell_quantity: 1,
    });
    store.updatePurchase(buy.id, {
      buy_date: "2026-01-05",
      buy_price: 120,
      buy_percentage: 75,
      quantity: 3,
    });
    store.updateSale(sale.id, {
      sell_date: "2026-02-02",
      sell_price: 200,
      sell_percentage: 100,
      sell_quantity: 2,
    });
    expect(store.listCardSummaries(folderId)[0]).toMatchObject({
      copies_bought: 3,
      copies_sold: 2,
      total_cost: 270,
      total_received: 400,
    });
    expect(() => store.updateSale(sale.id, { sell_quantity: 4 })).toThrow(
      /Cannot sell/,
    );
  });
});

describe("cards", () => {
  it("combines the same raw card and condition in a folder", () => {
    const a = store.addCard(raw("LP"));
    const b = store.addCard({ ...raw("LP"), name: " charizard " });
    expect(b.id).toBe(a.id);
    store.addPurchase({
      card_id: a.id,
      buy_date: "2026-01-01",
      buy_price: 100,
      buy_percentage: 80,
      quantity: 1,
    });
    store.addPurchase({
      card_id: b.id,
      buy_date: "2026-01-02",
      buy_price: 100,
      buy_percentage: 80,
      quantity: 1,
    });
    const [summary] = store.listCardSummaries(folderId);
    expect(store.listCardSummaries(folderId)).toHaveLength(1);
    expect(summary.quantity_owned).toBe(2);
  });

  it("keeps different conditions as separate entries", () => {
    const lp = store.addCard(raw("LP"));
    const mp = store.addCard(raw("MP"));
    expect(mp.id).not.toBe(lp.id);
  });

  it("treats the same card in another folder as separate", () => {
    const other = store.createFolder({ name: "Trade binder" });
    const a = store.addCard(raw());
    const b = store.addCard({ ...raw(), folder_id: other.id });
    expect(b.id).not.toBe(a.id);
    store.updateCard(a.id, { name: "Charizard Holo" });
    expect(store.listCardSummaries(other.id)[0].name).toBe("Charizard");
  });

  it("requires grade and cert number for slabs and blocks duplicate certs", () => {
    const slab = {
      type: "slab",
      folder_id: folderId,
      name: "Pikachu",
      card_number: "58/102",
      grading_company: "PSA",
      grade: 10,
      cert_number: "12345",
    } as const;
    store.addCard(slab);
    expect(() => store.addCard(slab)).toThrow(LocalStoreError);
    expect(() =>
      store.addCard({ ...slab, cert_number: "999", grade: 11 }),
    ).toThrow(/Grade/);
    expect(() => store.addCard({ ...slab, cert_number: " " })).toThrow(
      /Cert number/,
    );
  });

  it("deleting a folder removes its cards, purchases and sales", () => {
    const card = store.addCard(raw());
    store.addPurchase({
      card_id: card.id,
      buy_date: "2026-01-01",
      buy_price: 10,
      buy_percentage: 100,
      quantity: 1,
    });
    store.deleteFolder(folderId);
    const saved = JSON.parse(storage.map.get(STORAGE_KEY)!);
    expect(saved).toEqual({ folders: [], cards: [], purchases: [], sales: [] });
  });
});

describe("tags", () => {
  it("saves tidied tags on new and edited cards", () => {
    const card = store.addCard({
      ...raw(),
      tags: [" Vintage ", "vintage", "For  trade"],
    });
    expect(card.tags).toEqual(["Vintage", "For trade"]);
    const edited = store.updateCard(card.id, { tags: ["Binder 2"] });
    expect(edited.tags).toEqual(["Binder 2"]);
    expect(store.listCardSummaries(folderId)[0].tags).toEqual(["Binder 2"]);
    expect(store.addCard({ ...raw("NM") }).tags).toEqual([]);
  });

  it("refuses too many or too long tags", () => {
    expect(() => store.addCard({ ...raw(), tags: ["x".repeat(31)] })).toThrow(
      LocalStoreError,
    );
    const card = store.addCard(raw());
    expect(() =>
      store.updateCard(card.id, {
        tags: Array.from({ length: 21 }, (_, i) => `t${i}`),
      }),
    ).toThrow(LocalStoreError);
  });

  it("adds new tags to a raw card that is already in the folder", () => {
    const first = store.addCard({ ...raw(), tags: ["Vintage"] });
    const again = store.addCard({ ...raw(), tags: ["vintage", "Trade"] });
    expect(again.id).toBe(first.id);
    expect(again.tags).toEqual(["Vintage", "Trade"]);
    expect(store.listCardSummaries(folderId)).toHaveLength(1);
  });

  it("reads cards saved before tags existed", () => {
    const card = store.addCard(raw());
    const data = JSON.parse(storage.map.get(STORAGE_KEY)!);
    delete data.cards[0].tags;
    storage.map.set(STORAGE_KEY, JSON.stringify(data));
    expect(store.updateCard(card.id, { name: "Blastoise" }).tags).toEqual([]);
  });

  it("finds cards by tag in search", () => {
    const card = store.addCard({ ...raw(), tags: ["For trade"] });
    expect(cardMatches(card, "trade")).toBe(true);
    expect(cardMatches(card, "vintage")).toBe(false);
  });
});

describe("folder order", () => {
  const names = () => store.listFolders().map((f) => f.name);

  it("lists folders A to Z until reordered, then in the saved order", () => {
    const changes: Change[] = [];
    let n = 0;
    store = new LocalStore(
      storage,
      () => new Date("2026-11-27T00:00:00Z"),
      () => `f-${++n}`,
      (c) => changes.push(c),
    );
    const trade = store.createFolder({ name: "Trade" });
    const alpha = store.createFolder({ name: "Alpha" });
    expect(names()).toEqual(["Alpha", "Binder", "Trade"]);

    changes.length = 0;
    store.reorderFolders([trade.id, folderId, alpha.id]);
    expect(names()).toEqual(["Trade", "Binder", "Alpha"]);
    expect(changes).toHaveLength(3);
    expect(changes.every((c) => c.table === "folders")).toBe(true);

    // Swapping two only saves those two.
    changes.length = 0;
    store.reorderFolders([folderId, trade.id, alpha.id]);
    expect(names()).toEqual(["Binder", "Trade", "Alpha"]);
    expect(changes).toHaveLength(2);

    // New folders go at the end; the order survives a reload.
    store.createFolder({ name: "Aaa" });
    expect(new LocalStore(storage).listFolders().map((f) => f.name)).toEqual([
      "Binder",
      "Trade",
      "Alpha",
      "Aaa",
    ]);
  });
});

describe("card order in a folder", () => {
  const add = (name: string, folder = folderId) =>
    store.addCard({
      type: "raw",
      folder_id: folder,
      name,
      card_number: "1",
      condition: "NM",
    });
  const names = () => store.listCardSummaries(folderId).map((c) => c.name);

  it("lists cards A to Z until they are reordered", () => {
    add("Pikachu");
    add("Bulbasaur");
    add("Mew");
    expect(names()).toEqual(["Bulbasaur", "Mew", "Pikachu"]);
  });

  it("saves and queues a new order, then only the cards that moved", () => {
    const changes: Change[] = [];
    let n = 0;
    store = new LocalStore(
      storage,
      () => new Date("2026-11-27T00:00:00Z"),
      () => `new-${++n}`,
      (c) => changes.push(c),
    );
    add("Bulbasaur");
    add("Mew");
    const pika = add("Pikachu");
    changes.length = 0;

    const ids = () => store.listCardSummaries(folderId).map((c) => c.id);
    const [bulba, mew] = ids();
    store.reorderCards(folderId, [bulba, pika.id, mew]);
    expect(names()).toEqual(["Bulbasaur", "Pikachu", "Mew"]);
    // The first reorder gives every card a place.
    expect(changes).toHaveLength(3);
    expect(
      changes.every((c) => c.kind === "upsert" && c.table === "cards"),
    ).toBe(true);

    changes.length = 0;
    store.reorderCards(folderId, [pika.id, bulba, mew]);
    expect(names()).toEqual(["Pikachu", "Bulbasaur", "Mew"]);
    // After that, only the two cards that swapped places are saved.
    expect(changes).toHaveLength(2);

    // Same order again: nothing to save.
    changes.length = 0;
    store.reorderCards(folderId, ids());
    expect(changes).toHaveLength(0);

    // A fresh store reading the same browser storage sees the same order.
    expect(
      new LocalStore(storage).listCardSummaries(folderId).map((c) => c.name),
    ).toEqual(["Pikachu", "Bulbasaur", "Mew"]);
  });

  it("puts cards in a given order, with any left out after", () => {
    const a = add("A");
    const b = add("B");
    const c = add("C");
    store.reorderCards(folderId, [c.id, a.id]);
    expect(names()).toEqual(["C", "A", "B"]);
    store.reorderCards(folderId, [b.id, "not-a-card"]);
    expect(names()).toEqual(["B", "C", "A"]);
  });

  it("adds new cards and cards moved in from another folder at the end", () => {
    const other = store.createFolder({ name: "Other" });
    const zap = add("Zapdos");
    const abra = add("Abra");
    store.reorderCards(folderId, [zap.id, abra.id]);
    add("Mew");
    const moved = add("Charmander", other.id);
    store.updateCard(moved.id, { folder_id: folderId });
    expect(names()).toEqual(["Zapdos", "Abra", "Charmander", "Mew"]);
    // Editing a card in place keeps its spot.
    store.updateCard(abra.id, { name: "Alakazam" });
    expect(names()[1]).toBe("Alakazam");
  });

  it("does not touch other folders", () => {
    const other = store.createFolder({ name: "Other" });
    const x = add("X", other.id);
    add("A");
    add("B");
    store.reorderCards(folderId, []);
    expect(store.allData().cards.find((c) => c.id === x.id)?.sort_order).toBe(
      null,
    );
  });
});

describe("money", () => {
  it("matches the plan example: bought $100 at 80%, sold $100 at 100% = $20 profit", () => {
    const card = store.addCard(raw());
    store.addPurchase({
      card_id: card.id,
      buy_date: "2026-01-01",
      buy_price: 100,
      buy_percentage: 80,
      quantity: 1,
    });
    store.addSale({
      card_id: card.id,
      sell_date: "2026-02-01",
      sell_price: 100,
      sell_percentage: 100,
      sell_quantity: 1,
    });
    const [s] = store.listCardSummaries();
    expect(s).toMatchObject({
      total_cost: 80,
      average_cost: 80,
      total_received: 100,
      realized_profit: 20,
      quantity_owned: 0,
    });
  });

  it("uses average cost across purchases and allows partial sales", () => {
    const card = store.addCard(raw());
    store.addPurchase({
      card_id: card.id,
      buy_date: "2026-01-01",
      buy_price: 100,
      buy_percentage: 80,
      quantity: 2,
    });
    store.addPurchase({
      card_id: card.id,
      buy_date: "2026-02-01",
      buy_price: 120,
      buy_percentage: 100,
      quantity: 2,
    });
    store.addSale({
      card_id: card.id,
      sell_date: "2026-03-01",
      sell_price: 150,
      sell_percentage: 90,
      sell_quantity: 2,
    });
    const [s] = store.listCardSummaries();
    // cost = 2*80 + 2*120 = 400, average 100; received = 2*135 = 270
    expect(s).toMatchObject({
      copies_bought: 4,
      copies_sold: 2,
      quantity_owned: 2,
      average_cost: 100,
      total_received: 270,
      realized_profit: 70,
    });
  });

  it("blocks selling more than you bought, including by deleting a purchase", () => {
    const card = store.addCard(raw());
    const p = store.addPurchase({
      card_id: card.id,
      buy_date: "2026-01-01",
      buy_price: 10,
      buy_percentage: 100,
      quantity: 2,
    });
    expect(() =>
      store.addSale({
        card_id: card.id,
        sell_date: "2026-02-01",
        sell_price: 10,
        sell_percentage: 100,
        sell_quantity: 3,
      }),
    ).toThrow(/only 2 bought/);
    store.addSale({
      card_id: card.id,
      sell_date: "2026-02-01",
      sell_price: 10,
      sell_percentage: 100,
      sell_quantity: 2,
    });
    expect(() => store.deletePurchase(p.id)).toThrow(LocalStoreError);
    expect(() => store.updatePurchase(p.id, { quantity: 1 })).toThrow(
      LocalStoreError,
    );
    expect(store.listCardSummaries()[0].quantity_owned).toBe(0);
  });
});

describe("listings (sold quantity 0)", () => {
  it("records the asking price without changing profit or copies owned", () => {
    const card = store.addCard(raw());
    store.addPurchase({
      card_id: card.id,
      buy_date: "2026-01-01",
      buy_price: 100,
      buy_percentage: 80,
      quantity: 2,
    });
    store.addSale({
      card_id: card.id,
      sell_date: "2026-02-01",
      sell_price: 100,
      sell_percentage: 100,
      sell_quantity: 1,
    });
    store.addSale({
      card_id: card.id,
      sell_date: "2026-02-05",
      sell_price: 150,
      sell_percentage: 100,
      sell_quantity: 0,
    });
    const [s] = store.listCardSummaries();
    expect(s).toMatchObject({
      copies_sold: 1,
      quantity_owned: 1,
      total_received: 100,
      realized_profit: 20,
      asking_price: 150,
    });
  });

  it("uses the newest listing as the asking price, after percentage", () => {
    const card = store.addCard(raw());
    store.addPurchase({
      card_id: card.id,
      buy_date: "2026-01-01",
      buy_price: 100,
      buy_percentage: 100,
      quantity: 1,
    });
    expect(store.listCardSummaries()[0].asking_price).toBeNull();
    store.addSale({
      card_id: card.id,
      sell_date: "2026-03-01",
      sell_price: 200,
      sell_percentage: 90,
      sell_quantity: 0,
    });
    store.addSale({
      card_id: card.id,
      sell_date: "2026-02-01",
      sell_price: 120,
      sell_percentage: 100,
      sell_quantity: 0,
    });
    expect(store.listCardSummaries()[0].asking_price).toBe(180);
  });

  it("still rejects negative or fractional sold quantities", () => {
    const card = store.addCard(raw());
    const sale = {
      card_id: card.id,
      sell_date: "2026-02-01",
      sell_price: 10,
      sell_percentage: 100,
    };
    expect(() => store.addSale({ ...sale, sell_quantity: -1 })).toThrow(
      /0 or more/,
    );
    expect(() => store.addSale({ ...sale, sell_quantity: 0.5 })).toThrow(
      /0 or more/,
    );
  });
});

describe("search", () => {
  it("finds cards by name, number or cert number", () => {
    store.addCard(raw());
    store.addCard({
      type: "slab",
      folder_id: folderId,
      name: "Pikachu",
      card_number: "58/102",
      grading_company: "PSA",
      grade: 9,
      cert_number: "ABC123",
    });
    expect(store.searchCards("char").map((c) => c.name)).toEqual(["Charizard"]);
    expect(store.searchCards("58/").map((c) => c.name)).toEqual(["Pikachu"]);
    expect(store.searchCards("abc1").map((c) => c.name)).toEqual(["Pikachu"]);
  });

  it("needs every word to match, and matches condition and grade", () => {
    const zard = store.addCard(raw("NM"));
    const pika = store.addCard({
      type: "slab",
      folder_id: folderId,
      name: "Pikachu",
      card_number: "58/102",
      grading_company: "PSA",
      grade: 10,
      cert_number: "ABC123",
    });
    expect(cardMatches(zard, "  CHAR  nm ")).toBe(true);
    expect(cardMatches(zard, "char psa")).toBe(false);
    expect(cardMatches(pika, "pikachu psa 10")).toBe(true);
    expect(cardMatches(pika, "#58")).toBe(true);
    expect(cardMatches(pika, "")).toBe(true);
  });

  it("searches one folder only when given one", () => {
    const other = store.createFolder({ name: "Trade binder" }).id;
    store.addCard(raw());
    store.addCard({ ...raw(), folder_id: other });
    const inBinder = store.searchCards("char", folderId);
    expect(inBinder).toHaveLength(1);
    expect(inBinder[0].folder_id).toBe(folderId);
    expect(store.searchCards("char")).toHaveLength(2);
    expect(store.searchCards("", folderId)).toHaveLength(1);
  });
});

describe("editing a folder", () => {
  it("renames a folder and changes its description, keeping its cards", () => {
    store.addCard(raw());
    const changes: Change[] = [];
    // A second store on the same storage, to see the change it sends.
    store = new LocalStore(
      storage,
      () => new Date("2026-11-28T00:00:00Z"),
      () => "unused",
      (c) => changes.push(c),
    );
    const folder = store.updateFolder(folderId, {
      name: "  Main binder ",
      description: "Vintage",
    });
    expect(folder).toMatchObject({
      name: "Main binder",
      description: "Vintage",
    });
    expect(store.getFolder(folderId)?.name).toBe("Main binder");
    expect(store.listCardSummaries(folderId)).toHaveLength(1);
    expect(changes).toEqual([
      {
        kind: "upsert",
        table: "folders",
        row: expect.objectContaining({ id: folderId, name: "Main binder" }),
      },
    ]);
  });

  it("clears the description when it is left empty", () => {
    store.updateFolder(folderId, { description: "Vintage" });
    store.updateFolder(folderId, { name: "Binder", description: "  " });
    expect(store.getFolder(folderId)?.description).toBeNull();
  });

  it("refuses an empty name", () => {
    expect(() => store.updateFolder(folderId, { name: "  " })).toThrow(
      LocalStoreError,
    );
    expect(store.getFolder(folderId)?.name).toBe("Binder");
  });
});

describe("bulk actions", () => {
  it("moves several cards with their buys and sells, queuing one save each", () => {
    const changes: Change[] = [];
    let n = 100;
    store = new LocalStore(
      storage,
      () => new Date("2026-11-10T00:00:00Z"),
      () => `id-${++n}`,
      (c) => changes.push(c),
    );
    const other = store.createFolder({ name: "Trade binder" });
    const a = store.addCard(raw("NM"));
    const b = store.addCard({ ...raw("LP"), name: "Blastoise" });
    store.addPurchase({
      card_id: a.id,
      buy_date: "2026-11-01",
      buy_price: 100,
      buy_percentage: 80,
      quantity: 2,
    });
    store.reorderCards(folderId, [b.id, a.id]);
    changes.length = 0;

    const result = store.moveCards([a.id, b.id], other.id);

    expect(result).toEqual({ moved: [a.id, b.id], skipped: [] });
    expect(store.listCardSummaries(folderId)).toEqual([]);
    const there = store.listCardSummaries(other.id);
    expect(there.map((c) => c.name)).toEqual(["Blastoise", "Charizard"]);
    expect(there.every((c) => c.sort_order === null)).toBe(true);
    expect(there.find((c) => c.id === a.id)?.copies_bought).toBe(2);
    expect(changes.map((c) => c.kind === "upsert" && c.row.id)).toEqual([
      a.id,
      b.id,
    ]);
  });

  it("leaves a card the target folder already has where it is", () => {
    const other = store.createFolder({ name: "Other" });
    const here = store.addCard(raw("NM"));
    const fine = store.addCard(raw("LP"));
    store.addCard({ ...raw("NM"), folder_id: other.id });

    const result = store.moveCards([here.id, fine.id], other.id);

    expect(result).toEqual({ moved: [fine.id], skipped: [here.id] });
    expect(store.listCardSummaries(folderId).map((c) => c.id)).toEqual([
      here.id,
    ]);
  });

  it("refuses a folder that does not exist", () => {
    const a = store.addCard(raw());
    expect(() => store.moveCards([a.id], "nope")).toThrow(LocalStoreError);
    expect(store.listCardSummaries(folderId)).toHaveLength(1);
  });

  it("deletes several cards and their buys and sells", () => {
    const a = store.addCard(raw("NM"));
    const b = store.addCard(raw("LP"));
    const keep = store.addCard(raw("MP"));
    store.addPurchase({
      card_id: a.id,
      buy_date: "2026-11-01",
      buy_price: 10,
      buy_percentage: 100,
      quantity: 1,
    });
    store.deleteCards([a.id, b.id, "missing"]);
    expect(store.listCardSummaries(folderId).map((c) => c.id)).toEqual([
      keep.id,
    ]);
    expect(store.allData().purchases).toEqual([]);
  });
});
