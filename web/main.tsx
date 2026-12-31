import { render } from 'preact';
import type { LevelData } from '../engine/index.ts';
import thorns from '../levels/crown-in-the-thorns.json';
import { Book } from './Book.tsx';
import './book.css';

render(<Book data={thorns as unknown as LevelData} />, document.getElementById('book')!);
