# Rubber Calib 0.8 verification

13 December 2026 · Windows x64 · Abaqus/Standard 2024 · MPa, N, mm, s

**Scope.** These checks exercise the implemented equations, parameter fitting and example exports. They do not establish that a law is appropriate for your compound, or that a production seal will match a specified CLD or retention force. The [feature map](coverage.html) lists the implemented subset of MCalibration.

## Numerical checks

Run `python tests/reference.py` from the source package with Python, NumPy, SciPy and Node.js available. Seed 24218 fixes the noisy examples. The script calls the same JavaScript modules that the executable embeds. It computes reference values separately in Python.

| Check | Result for this build |
|---|---|
| Five incompressible energies and nominal stresses over tension, compression, planar tension, equibiaxial tension and simple shear | 675 pairs. Complex-step energy derivatives gave a maximum stress difference of 1.56 × 10⁻¹⁵ MPa or less. Maximum energy density difference was below 9 × 10⁻¹⁶ MPa. |
| Scaled least squares | 1–7 columns matched NumPy. Linearly dependent columns rejected. |
| Parameter recovery | 15 noiseless datasets including eight two-term Ogden cases. Every coefficient met the tolerance of 10⁻⁸ plus 2 × 10⁻⁶ times its reference magnitude. |
| Noisy fits | Across five laws the largest weighted residual norm difference from SciPy least_squares initialized at the generating parameters was below 4 × 10⁻¹⁷. This is a local cross-check. |
| Mullins softening | 101 error-function comparisons and three synthetic multi-peak recovery tests passed. Worst fitted stress RMSE below 9 × 10⁻¹³ MPa. |
| Shear viscoelasticity | Six fixed relaxation times. Independent ramp integration and complex dynamic moduli with SciPy nonnegative least squares. Maximum modulus difference below 1.3 × 10⁻¹⁵ MPa. |
| Other calculations | 29 eight-chain stresses checked by independent root finding. Hydrostatic slope, D₁, elastic modulus, Poisson ratio, tensile hardening and peak cutoff checked on generated data. |

The stress convention follows the [Abaqus hyperelastic definitions](https://docs.software.vt.edu/abaqusv2025/English/SIMACAEMATRefMap/simamat-c-hyperelastic.htm). The [Mullins law](https://abaqus.uclouvain.be/English/SIMACAEMATRefMap/simamat-c-mullins.htm) and [time-domain viscoelasticity](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEMATRefMap/simamat-c-timevisco.htm) use separate identification tests. The uniform tensile conversion uses the [Abaqus plastic-strain convention](https://abaqus.uclouvain.be/English/SIMACAEGSARefMap/simagsa-c-matdefining.htm).

## Fresh solver checks

Each row is a separate comparison with Abaqus. All five solver jobs completed. The final message files reported intentionally disconnected specimens. No zero-pivot warnings remained.

| Synthetic check | Maximum observed discrepancy | Acceptance limit |
|---|---|---|
| [25 rubber reactions](audit/reaction_checks.csv), 5 laws × 5 paths | 0.001474% or less | 0.05% |
| [240 frames](audit/history_checks.csv), Mullins-only shear | 4.51 × 10⁻⁸ MPa | 10⁻⁴ MPa |
| Same frames, small-amplitude shear relaxation | 5.45 × 10⁻⁸ MPa or less | 2 × 10⁻⁶ MPa |
| Same frames, combined card at the end of recovery | 1.81 × 10⁻⁶ MPa from the softened equilibrium limit | 10⁻⁴ MPa |
| [Metal stress](audit/metal_checks.csv), 160 integration point readings | 0.000488 MPa or less | 0.01 MPa |
| Hydrostatic and confined states using [coefficients](audit/volume_checks.csv) and [test data](audit/volume_data_checks.csv), 40 readings | Stress below 1.67 × 10⁻⁶ MPa and volume ratio difference below 2.73 × 10⁻⁸ | 10⁻⁴ MPa and 10⁻⁶ |

The combined Mullins and viscoelastic transient still needs an independent finite-strain reference. The combined test checks the initial rate response and final recovery. Existing CLD and contact comparisons replay stored solver data. No production test measurements were supplied.

## Changes prompted by the checks

- On one exact Ogden example with μ₁ = 0.28 MPa, α₁ = 2.22, μ₂ = 0.73 MPa and α₂ = 3.19, the older search returned approximately 0.028, 0.344, 0.981 and 3.009 despite a normalized error of only 0.0405%. Multiple starts and smaller restarts now recover the generating values in this case. Ogden and Mullins optimization still have bounds and local minima. The Arruda–Boyce fitter now checks both endpoints and sampled minima in reciprocal locking stretch.
- Repeated readings at identical deformation states no longer count as independent parameter constraints. The fits reject insufficient distinct states. Shear and planar tests alone cannot determine the signs of Ogden exponents. A positive sampled slope is only a screen for the tested paths.
- In the shear verification deck, prescribing all degrees of freedom left the pressure of the incompressible hybrid elements unresolved. Freeing the positive Z face in Z removed the zero pivots. The history check now examines the adjacent solver message file when available.

## Before using a material on an assembly

Use measured independent validation series. Check specimen area, local strain, surface condition, machine compliance and the actual loading history. Confirm stability and convergence in Abaqus. Compare total force or force per loaded length consistently, shape at matching closures, and insertion and withdrawal after the real dwell. Check sensitivity to contact, friction, mesh and end constraints. High agreement on a unit cube cannot quantify uncertainty in those inputs.
