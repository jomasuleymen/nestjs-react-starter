import type { Customer, CustomerStatus } from '../../model/customers.types';

const contacts: [string, string, string, CustomerStatus][] = [
  ['Алия Садыкова', 'Forma Studio', 'aliya', 'active'],
  ['Михаил Орлов', 'Nord Logistics', 'm.orlov', 'lead'],
  ['Дана Абишева', 'Qala Design', 'dana', 'active'],
  ['Артём Волков', 'Vertex', 'artem', 'active'],
  ['София Ким', 'Bloom Coffee', 'sofia', 'archived'],
  ['Тимур Исаев', 'Arman Group', 'timur', 'lead'],
  ['Алина Кузнецова', 'Lime Media', 'alina', 'active'],
  ['Руслан Омаров', 'Aspan Tech', 'ruslan', 'lead'],
  ['Вера Новикова', 'Forma Studio', 'vera', 'active'],
  ['Илья Ли', 'Vertex', 'ilya', 'archived'],
  ['Амина Байжанова', 'Qala Design', 'amina', 'active'],
  ['Егор Миронов', 'Nord Logistics', 'egor', 'lead'],
  ['Лейла Ахметова', 'Bloom Coffee', 'leila', 'active'],
  ['Олег Котов', 'Aspan Tech', 'oleg', 'active'],
  ['Алихан Мусаев', 'Terra', 'alikhan', 'archived'],
  ['Елена Захарова', 'Lime Media', 'elena', 'lead'],
  ['Максим Романов', 'Terra', 'max', 'active'],
  ['Жанна Серикова', 'Forma Studio', 'zhanna', 'active'],
  ['Антон Павлов', 'Vertex', 'anton', 'lead'],
  ['Алия Белова', 'Aspan Tech', 'a.belova', 'archived'],
  ['Даниил Ершов', 'Nord Logistics', 'dan', 'active'],
  ['Самал Касымова', 'Arman Group', 'samal', 'active'],
  ['Никита Попов', 'Qala Design', 'nikita', 'lead'],
  ['Мария Иванова', 'Terra', 'maria', 'active'],
];

export const fixtures: Customer[] = contacts.map(([name, company, email, status], index) => ({
  id: String(index + 1),
  name,
  company,
  email: email + '@example.com',
  phone: '+1 202 555 01' + String(index).padStart(2, '0'),
  status,
  createdAt: new Date(Date.UTC(2026, 9, 28 - index * 2)).toISOString(),
  notes:
    index === 0 ? 'Предпочитает общение по почте. Отправить предложение по новой коллекции.' : '',
}));
