import { describe, expect, it } from "vitest";
import { createSerialQueue } from "./configSave";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe("createSerialQueue", () => {
  it("runs writes in order and continues after a rejected write", async () => {
    const enqueue = createSerialQueue();
    const first = deferred<void>();
    const started: string[] = [];

    const firstWrite = enqueue(async () => {
      started.push("first");
      await first.promise;
      throw new Error("write failed");
    });
    const secondWrite = enqueue(async () => {
      started.push("second");
      return "saved";
    });

    await Promise.resolve();
    expect(started).toEqual(["first"]);
    first.resolve();

    await expect(firstWrite).rejects.toThrow("write failed");
    await expect(secondWrite).resolves.toBe("saved");
    expect(started).toEqual(["first", "second"]);
  });
});