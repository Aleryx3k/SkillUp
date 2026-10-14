import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// jsdom не реализует прокрутку — WebinarChat вызывает scrollTo при новом сообщении.
Element.prototype.scrollTo = () => {};

// Размонтируем компоненты между тестами (auto-cleanup выключен без globals-режима).
afterEach(() => cleanup());
