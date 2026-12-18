import { useEffect, useRef } from 'react';
import { mountLab } from './labViewer.js';
import './labViewer.css';

export default function EquipmentLab({items}) {
  const container = useRef(null);
  useEffect(() => mountLab(container.current,items), [items]);
  return <section className="section" id="equipment" aria-label="Explore the hardware" ref={container} />;
}

