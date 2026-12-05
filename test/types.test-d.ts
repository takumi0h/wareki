import { describe, expectTypeOf, test } from "vitest";
import {
  type CalendarDate,
  type DateInput,
  type Era,
  type EraCode,
  ERAS,
  findEra,
  toCalendarDate,
  toWarekiParts,
  type WarekiParts,
  wareki,
  type WarekiResult,
} from "../src/index.ts";
import type { Temporal } from "temporal-polyfill";

describe("public types", () => {
  test("wareki", () => {
    expectTypeOf(wareki).parameter(0).toEqualTypeOf<DateInput>();
    expectTypeOf(wareki).returns.toEqualTypeOf<WarekiResult>();
    expectTypeOf<WarekiResult>().toEqualTypeOf<string | number>();
    expectTypeOf(wareki).toBeCallableWith();
    expectTypeOf(wareki).toBeCallableWith("2019-05-01", { unit: true });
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
    // @ts-expect-error unknown option
    wareki("2019-05-01", { suffix: true });
  });

  test("eras", () => {
    expectTypeOf(ERAS).toEqualTypeOf<readonly Era[]>();
    expectTypeOf<Era["code"]>().toEqualTypeOf<EraCode>();
    expectTypeOf<EraCode>().toEqualTypeOf<"meiji" | "taisho" | "showa" | "heisei" | "reiwa">();
    expectTypeOf(findEra).returns.toEqualTypeOf<Era | undefined>();
    expectTypeOf(toWarekiParts).returns.toEqualTypeOf<WarekiParts | undefined>();
    expectTypeOf(toCalendarDate).returns.toEqualTypeOf<CalendarDate | undefined>();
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
