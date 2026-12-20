/* SQL column list and the shapes sent to the browser */
const { IU, VR, sizeList } = require("./helpers");

/* the light product query: images are replaced with "@data" so the bytes never leave the database for list requests */
const LIGHT = gal => `p.id,p.name,p.price,p.was,p.cat,p.stock,p.vars,p.sizes,p.descr,p.arch,p.rev,p.created,p.size_prices,p.hide_stock,p.note,
  case when p.img like 'data:%' then '@data' else p.img end as img,
  (select coalesce(jsonb_agg(case when v->>'imageUrl' like 'data:%' then jsonb_set(v,'{imageUrl}','"@data"') else v end order by o),'[]'::jsonb) from jsonb_array_elements(p.variations) with ordinality as t(v,o)) as variations,
  (select coalesce(jsonb_object_agg(k, case when val like 'data:%' then '@data' else val end),'{}'::jsonb) from jsonb_each_text(p.size_images) as t3(k,val)) as size_images,
  ${gal ? `(select coalesce(jsonb_agg(case when g like 'data:%' then '@data' else g end order by o),'[]'::jsonb) from jsonb_array_elements_text(p.gallery) with ordinality as t2(g,o)) as gallery` : `'[]'::jsonb as gallery`}`;

/* Catalog lists leave out the big variation/gallery images (full=false); GET /api/products/:id sends them (full=true). */
/* size prices: only sizes that have their own price. A size without one uses the product's base price. */
const SPR = (r, sizes) => Object.fromEntries(sizes.filter(k => r.size_prices && r.size_prices[k] != null && r.size_prices[k] !== "" && Number.isFinite(Number(r.size_prices[k]))).map(k => [k, Number(r.size_prices[k])]));
const P = (r, full) => {
  const vs = VR(r), sizes = Array.isArray(r.sizes) ? r.sizes : [];
  return {
    id: r.id, name: r.name, title: r.name, price: r.price, basePrice: r.price, was: r.was, cat: r.cat, stock: r.stock,
    vars: vs.map(v => v.name),
    variations: vs.map(({ imageUrl, ...v }) => ({ ...v, imageUrl: IU(r.id, r.rev, "v/" + encodeURIComponent(v.id), imageUrl), hasImage: !!imageUrl })),
    sizes, hasSizes: sizes.length > 0, availableSizes: sizes.length ? sizes : null, sizePrices: SPR(r, sizes),
    sizeImages: Object.fromEntries(Object.entries(r.size_images || {}).filter(([k, x]) => x && sizes.includes(k)).map(([k, x]) => [k, IU(r.id, r.rev, "s/" + encodeURIComponent(k), x)])),
    img: IU(r.id, r.rev, "main", r.img), gallery: full ? (r.gallery || []).map((x, i) => IU(r.id, r.rev, "g/" + i, x)) : undefined,
    desc: r.descr, description: r.descr, hideStock: !!r.hide_stock, note: r.note || "", arch: r.arch, favs: r.favs, sold: r.sold
  };
};
const SA = a => a && { street: a.street || "", barangay: a.brgy || "", city: a.city || "", province: a.prov || a.region || "", region: a.region || "", postalCode: a.zip || "", note: a.note || "", country: a.country || "Philippines" };
const O = r => ({ id: r.id, name: r.name, phone: r.phone, method: r.method, addr: r.addr, shippingAddress: SA(r.addr), pickup: r.pickup_at, pay: r.pay, paymentMethod: r.pay, note: r.note, items: r.items, subtotal: r.subtotal, fee: r.fee, total: r.total, status: r.status, orderStatus: r.status, created: r.created });
const SUP = r => ({ id: r.id, name: r.name, contact: r.contact, topic: r.topic, message: r.message, status: r.status, created: r.created });

module.exports = { LIGHT, P, SA, O, SUP, sizeList };
