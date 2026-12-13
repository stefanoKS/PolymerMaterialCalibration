# Installed MCalibration audit

**13 December 2026 · Windows · functional inspection.** Windows' installation record says MCalibration **6.7.1**. The executable launched from `C:\Program Files\PolymerFEM\MCalibration` reports **6.6.0**, built 9 May 2022. The labels below refer to the observed runtime. PolyUMod 6.4.2 is listed separately. No executable was modified. Only system examples and library entries were used. Personal calibration projects were left unopened.

## What the running program exposes

The [searchable feature map](coverage.html) records each observed item. I reopened the installed selector and checked the Abaqus group. Hyperelastic–Mullins and Hyperelastic–Viscoelastic each display M and AB. The combined Hyperelastic–Mullins–Viscoelastic route displays AB only. The independent app follows the latter division by running the coupled history in Abaqus. It has no vendor solver inside the browser.

**v0.3 coverage.** Of the 117 commands, 86 have a partial in-house counterpart, 27 are open and four are vendor-specific. Of 111 selector entries, eight have some independent implementation, including the generic Abaqus template route and the limited eight-chain reference. The other 103 include unimplemented laws, external solver adapters and database presets. These counts classify the observed interface. They cannot measure the fraction of the original program reproduced. Examples of substantial gaps are Hyperfoam, parallel rheological networks, combined cyclic metal hardening, nonlinear creep, fatigue, user-defined constitutive routines and automatic experimental design. The [numeric editor](records.html) and [material library](materials.html) store independent formats.

- [117 commands in nine top-level menus](audit/commands.csv). The inventory records the command, current counterpart or gap, and test status. Further options within dialogs and model combinations can add behavior.
- [111 selector entries across eight groups](audit/models.csv), including 21 database presets, 21 PolyUMod entries, 33 Abaqus entries, 14 Ansys, 10 COMSOL, 7 LS-DYNA, 2 Marc and 3 Radioss entries. These include wrappers, submenus and templates. M, AB, AN, LS, CO, MA and RA mean the internal evaluator, Abaqus, Ansys, LS-DYNA, COMSOL, Marc and Radioss respectively. A label is an advertised route and does not verify an installation.
- Five major workspaces or entry points cover recent files, extraction, data, calibration and the material library. The Extract button was observed. Its full workflow remains untested. Other controls include units, user-defined bounds and optimization flags, conditioning cycles, direction and temperature dependence, output logs, progress, comments and calibrated model history.
- Windows exposes all four installed examples as XML projects. Formats 4.0.0 and 6.0.0 occur in those examples, independently of the application version. Four library files are XML, two use older whitespace tables. The reader inspected all ten files and retained source parameter names and flags. Some data live in original arrays. Compressed arrays, all vendor metadata, edited histories and proprietary model execution are not reproduced.

### Load-case coverage

| Type observed | Current replacement and limitation |
|---|---|
| Stress–strain history | Reads plain project arrays and fits one monotonic branch per CSV series. Complete time histories remain available for export. |
| Virtual segments | Virtual loading on explicit strain histories for five dense rubber laws. No stress control or segment builder. |
| Dynamic storage and loss moduli | [Isothermal shear DMA](history.html), fixed-time spectrum. Temperature shifting remains open. |
| General external inverse problem | Compares paired force curves or multiple supplied cases with tracked shape. Generic solver control remains open. |
| Abaqus external inverse problem | [Native cards, job runner, ODB fields and bounded search](LINK.md) for monotone branches. Adaptive inverse fitting remains open. |
| Creep | Requires a load-controlled history integrator and creep-specific validation. |
| Stress relaxation | Prescribed small shear histories with finite ramps. [Mullins and viscoelasticity](HISTORY.md) are identified sequentially. Abaqus runs the coupled history. Simultaneous transient fitting remains open. |
| Permanent set | Protocol defined. Plastic or evolving-reference response remains open. |
| Poisson ratio | Measured elastic transverse strain in [Metal](metal.html). Incompressible rubber conversion assumes volume conservation. |
| Young's modulus | Tensile elastic window and original shear fit. Directional and temperature-dependent modulus fitting remain open. |
| Ball drop | Needs dynamic contact, inertia and rebound validation. |
| Compression with friction | Includes a friction reduction and force comparison. No inverse puck solver. |
| Dogbone tension | Uses local gauge strain and area. No full-field inverse shoulder or necking analysis. |
| Fatigue | Needs independent fatigue data, a damage law and cycle-count validation. |
| Graph data | Series and candidate overlays, residuals, custom colors, line styles, markers, numeric axes, zoom, legend controls, PNG output and browser printing. Manual digitizing and full report editing remain open. |

The original showed CMA-ES and weighted NMAD as the current settings. The replacement uses different optimizers, fit weights and branch handling. Its independent test results apply only to the documented paths. The inventory is a working record of coverage. It does not certify the commercial features.

## A reproducible finding

I ran **Run Once** on the supplied chloroprene `example_01.mcal` without recalibration. I read [the 235 displayed predicted points](audit/example01_prediction.csv) from the results table. The stored time and log strain match all displayed rows. The true-stress RMS difference between the program and the experiment is **0.065343 MPa**. This is a chloroprene example, unrelated to any production EPDM grade.

| Computation on the same predictions | Result |
|---|---|
| 100 × Σ abs(error) / Σ abs(measured) | 14.337276%, matching the file's saved 14.3373 |
| 100 × Σ abs(error) / Σ abs(predicted) | 13.923481%, matching the runtime's 13.9235 |
| Largest true-stress difference between independent incompressible eight-chain theory and MCalibration | 0.00005904 MPa, about 0.008% of peak predicted magnitude |

The two numerical matches support a normalization explanation for this example. They cannot establish the exact historical algorithm, weight rules for multiple load cases or a defect in either version. Dividing by the model response changes the scale as parameters change. Retain dimensional residuals and a fixed test-based denominator when comparing tools.

**Independent mechanics check.** With axial stretch λ = exp(log strain), chain stretch c = √[(λ² + 2/λ)/3], the reference true stress was μ(λ² − 1/λ) × L⁻¹(c/λL) / [c L⁻¹(1/λL)]. L(z) = coth(z) − 1/z was inverted numerically. This is a normalized incompressible [eight-chain formulation](https://royalsocietypublishing.org/doi/pdf/10.1098/rspa.2012.0461#page=4). It uses μ = 0.376842 MPa and λL = 5 from the example. The vendor file also specifies finite bulk stiffness, which the reference omits. The small discrepancy is plausible, with its cause unresolved. Agreement on this path says nothing about unloading hysteresis, other materials or other laws.

## Regression checks

From the project directory run `node tests/verify.js` and `node tests/lab.js`. The first checks five models against independently differentiated energies across five modes, parameter recovery, holdout isolation, singular-data handling, keyword field counts and force scoring. The second checks conversion, a constructed Prony history, paired effects, friction, and the reference above when the original example is present. Pass an alternate path to the example as the first argument if needed.

The local 2024 `rubberfit_yeoh.inp` benchmark contains 23 tension, 16 biaxial and 13 planar points. Passing its path to `node tests/verify.js` exercises all five fits. The series-normalized training errors here were 13.82% Neo-Hooke, 12.82% Mooney–Rivlin, 4.74% Yeoh, 4.54% two-term Ogden and 5.28% Arruda–Boyce. No points were held out for this software check. These values come from the new fitter. No Abaqus solver job was run for this check.

### Actual Abaqus/Standard 2024 check

I ran a separate [25-cube job](audit/rc_verify.inp) in the local solver using known synthetic coefficients written through the app's exporter. The 25 disconnected regions are intentional. Each unit cube uses one C3D8H element and a 1 mm² reference face. I summed the four nodal RF1 values on each loaded face, compared them with the independently evaluated nominal forces and obtained [25 passing checks](audit/reaction_checks.csv) at a 0.05% tolerance. The largest absolute relative error was **0.001474% or less**, for two-term Ogden in equal biaxial tension.

Each of five laws had one end point per path. The imposed nominal strains were +0.60 in tension, −0.30 in compression, +0.50 in planar tension, +0.30 per biaxial axis and 0.45 shear. The cases exercise sign, initial area, boundary conditions, coefficient order and the incompressible limit. To reproduce, use the commands at the top of [the job generator](tests/abaqus.js) in a new scratch directory with a licensed Abaqus installation.

**Open validation.** Check more strains, measured finite bulk stiffness, tangent, energy, volume change, stability and time-step sensitivity before part prediction. The commercial models and remaining features need their own reference cases. A small difference on one test cannot validate another material class.

### Additional verification in v0.3

See the [metal reduction and validation](METALS.md), [cyclic and time-response tests](HISTORY.md) and [Abaqus workflow](LINK.md). The force and shape records come from actual Abaqus/Standard 2024 solutions of synthetic problems. These checks evaluate the independent implementation. They do not imply that every MCalibration command, preset or constitutive model has been verified.
