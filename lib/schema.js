/* creates the tables on start-up (safe to run every time) */
const { db } = require("./db");

async function init() {
  await db.query(`
    create table if not exists users(id serial primary key, name text not null, email text unique, role text not null default 'customer', created timestamptz default now());
    create table if not exists settings(k text primary key, v jsonb not null);
    create table if not exists products(id serial primary key, name text not null, price numeric(12,2) not null, was numeric(12,2) not null default 0, cat text not null default '', stock int not null default 0, vars jsonb not null default '[]', img text not null default '', descr text not null default '', arch boolean not null default false, created timestamptz default now());
    create table if not exists orders(id serial primary key, user_id int references users(id), name text not null, phone text not null, method text not null, addr jsonb, pickup_at text not null default '', pay text not null, note text not null default '', items jsonb not null, subtotal numeric(12,2) not null, fee numeric(12,2) not null default 0, total numeric(12,2) not null, status text not null default 'Pending', created timestamptz default now());
    create table if not exists favorites(user_id int references users(id) on delete cascade, product_id int references products(id) on delete cascade, created timestamptz default now(), primary key(user_id,product_id));
    alter table products add column if not exists sizes jsonb not null default '[]';
    alter table products add column if not exists variations jsonb not null default '[]';
    alter table products add column if not exists gallery jsonb not null default '[]';
    alter table products add column if not exists rev int not null default 0;
    alter table products add column if not exists size_images jsonb not null default '{}';
    alter table products add column if not exists size_prices jsonb not null default '{}';
    alter table products add column if not exists hide_stock boolean not null default false;
    alter table products add column if not exists note text not null default '';
    create table if not exists support(id serial primary key, user_id int references users(id) on delete set null, name text not null, contact text not null, topic text not null, message text not null, status text not null default 'Open', created timestamptz default now());
  `);
}
module.exports = { init };
