import { describe, expectTypeOf, test } from "vitest";
import {
  type CalendarDate,
  type DateInput,
  type Era,
  type EraCode,
  ERAS,
  fromWareki,
  type GregorianDate,
  toWarekiParts,
  toWarekiYears,
  type WarekiParts,
  toWareki,
} from "../src/index.ts";
import type { Temporal } from "temporal-polyfill";

describe("public types", () => {
  test("toWareki", () => {
    expectTypeOf(toWareki).parameter(0).toEqualTypeOf<DateInput>();
    expectTypeOf(toWareki).returns.toEqualTypeOf<string | undefined>();
    expectTypeOf(toWareki).toBeCallableWith();
    expectTypeOf(toWareki).toBeCallableWith("2019-05-01", { unit: true });
  });

  test("accepted inputs", () => {
    expectTypeOf<string>().toExtend<DateInput>();
    expectTypeOf<number>().toExtend<DateInput>();
    expectTypeOf<Date>().toExtend<DateInput>();
    expectTypeOf<CalendarDate>().toExtend<DateInput>();
    expectTypeOf<Temporal.PlainDate>().toExtend<DateInput>();
    expectTypeOf<Temporal.PlainDateTime>().toExtend<DateInput>();
    expectTypeOf<Temporal.ZonedDateTime>().toExtend<DateInput>();
    expectTypeOf<Temporal.Instant>().toExtend<DateInput>();
  });

  test("rejected inputs", () => {
    expectTypeOf<null>().not.toExtend<DateInput>();
    expectTypeOf<boolean>().not.toExtend<DateInput>();
    expectTypeOf<{ year: number }>().not.toExtend<DateInput>();
    expectTypeOf(toWareki).toBeCallableWith("2019-05-01", { format: "{e}{y}.{m}.{d}" });
    // @ts-expect-error neither a known format nor a template
    toWareki("2019-05-01", { format: "dat" });
    // @ts-expect-error unknown option
    toWareki("2019-05-01", { suffix: true });
  });

  test("eras", () => {
    expectTypeOf(ERAS).toEqualTypeOf<readonly Era[]>();
    expectTypeOf<Era["code"]>().toEqualTypeOf<EraCode>();
    expectTypeOf<EraCode>().toEqualTypeOf<"meiji" | "taisho" | "showa" | "heisei" | "reiwa">();
    expectTypeOf(toWarekiParts).returns.toEqualTypeOf<WarekiParts | undefined>();
  });

  test("fromWareki", () => {
    expectTypeOf(fromWareki("平成30年")).toEqualTypeOf<GregorianDate | undefined>();
    expectTypeOf(fromWareki("平成30年", {})).toEqualTypeOf<GregorianDate | undefined>();
    expectTypeOf(fromWareki("平成30年", { as: "date" })).toEqualTypeOf<Date | undefined>();
    // @ts-expect-error unknown output
    fromWareki("平成30年", { as: "temporal" });
    const date = fromWareki("令和元年5月1日");
    if (date?.day !== undefined) {
      expectTypeOf(date).toEqualTypeOf<CalendarDate>();
    }
  });

  test("toWarekiYears", () => {
    expectTypeOf(toWarekiYears).returns.toEqualTypeOf<string[]>();
    expectTypeOf(toWarekiYears).toBeCallableWith(2019, { unit: true });
  });

  test("results are read-only", () => {
    expectTypeOf<Era>().toHaveProperty("start").toEqualTypeOf<CalendarDate>();
    const era = ERAS[0];
    if (era) {
      // @ts-expect-error read-only
      era.name = "x";
    }
  });
});
