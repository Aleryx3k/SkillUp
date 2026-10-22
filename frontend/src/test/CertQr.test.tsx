import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import jsQR from "jsqr";
import { CertQr } from "../pages/Certificates";

/** Читает нарисованный SVG обратно в сетку «тёмный / светлый» вместе с тихой зоной. */
function gridOf(svg: SVGSVGElement) {
  const total = Number(svg.getAttribute("viewBox")!.split(" ")[2]);
  const grid = Array.from({ length: total }, () => Array<boolean>(total).fill(false));
  const d = svg.querySelector("path")!.getAttribute("d")!;
  for (const m of d.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) grid[Number(m[2])][Number(m[1])] = true;
  return { grid, total };
}

/** Растеризует сетку в RGBA-пиксели: тёмные модули чёрные, остальное белое (так видит камера). */
function rasterize(grid: boolean[][], scale = 6) {
  const size = grid.length * scale;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = grid[Math.floor(y / scale)][Math.floor(x / scale)] ? 20 : 255;
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  return { data, size };
}

const URL = "http://localhost:5173/verify?code=A1B2C3D4E5F60718";

describe("QR-код сертификата", () => {
  it("настоящий QR: независимый декодер читает из нарисованной картинки ту же ссылку", () => {
    const { container } = render(<CertQr text={URL} size={106} />);
    const { grid } = gridOf(container.querySelector("svg")!);
    const { data, size } = rasterize(grid);

    const decoded = jsQR(data, size, size);

    expect(decoded?.data).toBe(URL);
  });

  it("читается и с кириллицей в ссылке (режим байтов UTF-8)", () => {
    const text = "https://example.ru/verify?code=Проверка-Сертификата";
    const { container } = render(<CertQr text={text} />);
    const { grid } = gridOf(container.querySelector("svg")!);
    const { data, size } = rasterize(grid);
    expect(jsQR(data, size, size)?.data).toBe(text);
  });

  it("тихая зона 4 модуля по краям пуста, фон белый — в любой теме страницы", () => {
    const { container } = render(<CertQr text={URL} />);
    const svg = container.querySelector("svg")!;
    const { grid, total } = gridOf(svg);
    for (let i = 0; i < total; i++) {
      for (let q = 0; q < 4; q++) {
        expect(grid[q][i] || grid[total - 1 - q][i] || grid[i][q] || grid[i][total - 1 - q]).toBe(false);
      }
    }
    expect(svg.querySelector("rect")!.getAttribute("fill")).toBe("#ffffff");
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toMatch(/QR-код/);
  });

  it("разные ссылки дают разные коды, одна и та же — один и тот же", () => {
    const a = render(<CertQr text={URL} />).container.querySelector("path")!.getAttribute("d");
    const b = render(<CertQr text={URL + "9"} />).container.querySelector("path")!.getAttribute("d");
    const c = render(<CertQr text={URL} />).container.querySelector("path")!.getAttribute("d");
    expect(a).not.toBe(b);
    expect(a).toBe(c);
  });

  it("слишком длинный текст не роняет страницу: QR просто не рисуется", () => {
    const { container } = render(<CertQr text={"x".repeat(5000)} />);
    expect(container.querySelector("svg")).toBeNull();
  });
});
