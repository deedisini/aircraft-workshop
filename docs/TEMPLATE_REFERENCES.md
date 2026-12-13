# Generic aircraft references

Four starting shapes for 0.1 use public aircraft references. Existing templates remain available. Reference names are retained in this authoring record only. All geometry is authored as editable catalog data using fuselages, mirrored wings and fins. No photos, logos or drawings are embedded.

| Template                    | Reference         | Reference dimensions                                 | Generic dimensions         |
| --------------------------- | ----------------- | ---------------------------------------------------- | -------------------------- |
| AW-09 High-wing trainer     | Cessna Skyhawk    | 8.3 m length, 11 m span                              | 8.4 m length, 11 m span    |
| AW-14 T-tail utility        | Pilatus PC-12 PRO | 14.4 m length, 16.28 m span                          | 14.4 m length, 16.3 m span |
| AW-38 Single-aisle airliner | Airbus A320ceo    | 37.57 m length, 35.8 m span with Sharklets           | 38 m length, 35.8 m span   |
| AW-62 Delta transport       | Concorde          | Museum listing gives 204 ft length and 83.83 ft span | 62 m length, 25.6 m span   |

## Sources

- [Textron Skyhawk specifications](https://cessna.txtav.com/en/piston/cessna-skyhawk) supply the trainer's scale and high-wing appearance.
- [Pilatus PC-12 PRO factsheet, exterior dimensions on page 4](https://www.pilatus-aircraft.com/assets/files/PC-12-PRO-Just-The-Facts-2025-web.pdf) supplies utility-aircraft proportions and the raised horizontal tail.
- [Airbus A320ceo dimensions](https://www.aircraft.airbus.com/en/aircraft/a320-family/a320ceo) supply airliner scale and fuselage width.
- [Museum of Flight Concorde entry](https://www.museumofflight.org/Exhibits-and-Events/Aircraft/concorde) supplies scale and the ogival delta reference.

## Geometry decisions

The trainer has a high-mounted, nearly straight wing with outboard taper and a compact conventional tail. The utility airframe has a lower tapered wing, a longer cabin and a T-tail. The airliner has a long constant-width cabin and a swept wing with a trailing-edge break. The delta transport has a slender body, a curved leading edge and a single vertical fin.

Component dimensions, station profiles and offsets are approximate design choices. Curves use the existing outline schema and deterministic geometry. All parts attach to the root fuselage using the existing template behavior. No schema migration is needed.

These templates represent the main airframe shapes, now including a separately editable cockpit canopy attached to the root fuselage. Engines, propellers, landing gear, passenger windows and winglets are omitted pending their component systems. They do not reproduce complete aircraft or imply performance figures.

## Additional generic layouts

The next four templates are authored generic silhouettes. The sailplane uses a narrow body, long tapered wings and a T-tail. The wide-body airliner uses a broad cabin, swept wings and a conventional tail. The military airlifter uses a bulky body, high wings and a T-tail. The military twin-tail jet uses a pointed body, angular wings, horizontal stabilizers and two separated vertical fins.

All four reuse the current component and outline schema. Dimensions and proportions are visual design choices. Military templates contain exterior airframe shapes only. They add no weapons, operational systems or performance calculations. The seven earlier templates and the blank project retain their identifiers and geometry.
