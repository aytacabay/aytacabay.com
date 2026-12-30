const paths = {
notebook:"M5 3h16v18H5zM2 7h6m-6 5h6m-6 5h6m4-10h5m-5 5h4",
 device:"M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2Zm4 3h4m-4 14h4",
 layers:"M2 8l10-6 10 6-10 6zM2 12l10 6 10-6M2 16l10 6 10-6",
 erase:"M3 15 15 3l7 7-11 11H8zM7 11l7 7m-3 3h11",
 stamp:"M5 14h14q2 0 2 4H3q0-4 2-4ZM9 14V9a4 4 0 1 1 6 0v5M5 22h14",
 layout:"M3 3h18v18H3zM10 3v18m0-12h11",
 mic:"M9 5a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1m-7 8v4m-4 0h8",
 cash:"M2 5h20v14H2zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM6 12h.2m11.6 0h.2",
 bubble:"M4 17q-7-15 8-15a10 10 0 1 1-5 19l-5 1zM8 12h.1m3.9 0h.1m3.9 0h.1",
 volume:"M3 8h4l6-5v18l-6-5H3zM17 8q4 4 0 8m3-11q6 7 0 14",
 globe:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z",
 heart:"M12 21 3 12C-2 5 7-2 12 6c5-8 14-1 9 6z",
 play:"M3 8q2-6 9-3 7-3 9 3l2 10q-1 5-7-1H8q-6 6-7 1ZM6 11h5m-2.5-2.5v5M16 10h.2m2 3h.2",

 photo:"M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2ZM2 17l5-5 4 4 6-7 5 6M9 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0",
 film:"M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2ZM2 8h20M6 3l3 5m4-5 3 5m-6 4 5 2.5-5 2.5z",
 files:"M8 16V4q0-2 2-2h6l5 5v9q0 2-2 2h-9q-2 0-2-2ZM15 2v6h6M4 7v13q0 2 2 2h10M12 12h5",
 size:"M6 2v15q0 1 1 1h15M2 6h15q1 0 1 1v15M11 13l10-10m-5 0h5v5",
 cut:"M9 6a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm0 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM8 8l13 12M8 16 21 4",
 music:"M10 18a4 3 0 1 1-8 0 4 3 0 1 1 8 0Zm0 0V6l11-3v12m0 0a4 3 0 1 1-8 0 4 3 0 1 1 8 0ZM10 10l11-3",
 swap:"M3 8h18l-5-5m5 13H3l5 5",
 brush:"M8 14 19 3q3-2 2 2l-9 12m-4-3q-4 0-4 4l-2 3q9 2 10-4z",
 page:"M5 2h10l5 5v15H5zM14 2v6h6M9 12h7m-7 4h4",
 album:"M7 3h14v16H7zM3 7v15h15M7 16l5-6 3 3 2-2 4 5M11 7h.1",
 zip:"M2 6V4h7l3 3h10v13H2ZM13 7v3h-3v3h3v3h-3",
 pen:"M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-7 2zM13 6l5 5M4 15l5 5m5 1h8",
 lines:"M3 5h18M3 10h13M3 15h8M3 20h6m5-2 2 2 5-6",
 code:"M7 6 1 12l6 6M17 6l6 6-6 6M14 3l-4 18",
 qr:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM15 14v4h5v3m1-7h-1m-6 7h1",
 scan:"M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5m-1-4h20M7 7h3m4 10h3",
 palette:"M12 2C0 2-2 18 10 22q6 1 4-4t4-4c7 1 5-12-6-12ZM7 10h.5M11 6h.5M17 8h.5M7 15h.5",
 percent:"M4 20 20 4M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm12 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
 date:"M3 5h18v16H3zM8 2v6m8-6v6M3 11h18M8 15h1m5 0h1",
 clock:"M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9 1h6m-3 7v6l4 2m4-11 1-1",
 star:"m12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1z",
 lock:"M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 5v2",
 search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
 arrow:"M4 12h16m-7-7 7 7-7 7",
 upload:"M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5"
};
export function icon(name, size = 22) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 24 24");
  svg.setAttribute("width",size);
  svg.setAttribute("height",size);
  svg.setAttribute("aria-hidden",true);
  const path = document.createElementNS(svg.namespaceURI,"path");
  path.setAttribute("d",paths[name]);
  svg.append(path);
  return svg;
}
