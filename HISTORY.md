# Separate loading history from loading speed

Use [Cycles & time](history.html) to assemble a candidate native Abaqus/Standard material. Choose one of five dense-rubber backbones, enable Mullins for stress softening, and add optional shear relaxation using either a ramp history or dynamic moduli. The two plots show separate identification experiments. The combined prediction comes from the FE analysis. The installed application also labels this combination as an Abaqus route.

## What to measure

| Observable | Test and fixture | Decision |
|---|---|---|
| Virgin stiffness and lateral response | Fresh specimens at the service temperature. Use the tension, planar, shear and low-friction compression fixtures in the test plan. Record relaxed observations at increasing amplitudes. | Use the initial loading envelope. For each series retain the entire path including its first maximum. Preconditioned data alone cannot reveal virgin damage. |
| Lower stress below a previous maximum | Virgin loading, partial unload, full unload and reload. Use increasing maxima, for example 30%, 60% and 100% of the intended **working amplitude** within fixture limits. Include many readings below each maximum. Repeat on other specimens and reserve a different peak sequence for checking. | Match elapsed time and temperature. Obtain relaxed readings on both branches using a documented relaxation criterion. Compare changes with rate and recovery time. |
| Force decay at fixed local strain | Bonded simple shear with optical local strain. Identify a small-amplitude linear regime by comparing at least two amplitudes. Include the measured ramp and hold through a stable plateau. Repeat at another rate. | Separate force drift, grip motion, heating, damage and bulk effects. Extend window to resolve slow mechanisms or measure a separate equilibrium reference. |
| Storage and loss versus frequency | Isothermal shear DMA in the verified small-signal region. Record Hz, G′, G″ in MPa and fixture correction. Verify phase and inertia limits. | Fit a common nonnegative spectrum. Do not interchange tensile E′ with G′. A standard Autograph test alone does not establish calibrated DMA capability. |
| Residual gap, permanent set, loop area | Remove force, observe the free shape over recovery time and repeat after a real dwell. Compare several rates. | Persistent set, accumulating cycle damage or nonlinear rate effects may need another law. Mullins with a linear spectrum cannot reproduce all of them. |

Use a different virgin specimen for each series ID. Reserve full specimens and histories for checking. The first pass should include repeated records at a common temperature with identical cure and surface conditions. Track cut-core, skin-on, compact and cellular material separately. Do not assign a solid EPDM law to a sponge layer based on polymer chemistry.

## Cyclic fit

1. Load [this layout](templates/equilibrium.csv) or try the [synthetic example](abaqus_link/history/equilibrium.csv). Use series, mode, role, time in seconds, signed engineering strain and nominal stress in MPa. Modes are tension, compression, shear, planar and biaxial. Compression uses negative strain and stress. Use one direction with unloading toward zero. Time must increase per series. Start unloaded and undeformed. Retain real chronology and identify relaxed readings before import. The cyclic fitter does not correct viscous lag automatically.
2. Assign fit or check to entire series. Each newly reached absolute strain on a virgin path supplies a backbone point. Inspect noisy extrema and hold segments before use. The app fits the primary curve to the chosen energy law. It then recovers the [Ogden–Roxburgh parameters](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEMATRefMap/simamat-c-mullins.htm) from observations below past peak energy. At least six informative points spanning at least two sufficiently separated maxima are required. With one maximum, m and β cannot be separated.
3. For isochoric energy W in MPa and its running maximum H, the nominal response is the virgin stress times η = 1 − erf[(H − W)/(m + βH)]/r. The search projects 1/r onto the stress residual for each trial m, β. It uses the original series scale and count to weight residuals, a logarithmic grid and bounded Nelder–Mead refinement from several starts. Bounds for m/Hmax are 10⁻⁶ to 10², for β 10⁻⁷ to 10², with 0 < 1/r ≤ 0.999999. Zero limits are approximated. The [native keyword](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEKEYRefMap/simakey-r-mullinseffect.htm) takes r, m, β. A boundary fit or similar errors for widely differing values imply weak identification. Repeat fits by specimen or peak and check prediction variability.
4. Verify the shape of each unload and reload, the recovered zero-force location and the rate trend. This ideal softening law retraces an equilibrium branch at a fixed maximum. A measured open loop can remain even after the peak is correct. Do not use the same unloading deficit to identify both damage and relaxation.

## Viscoelastic fit

Select one source. The [relaxation demo](abaqus_link/history/relaxation.csv) begins at rest with time_s,gamma,tau_MPa. Here tau_MPa is measured shear stress. The [DMA demo](abaqus_link/history/dma.csv) uses Hz,storage_MPa,loss_MPa. Enter one to six increasing positive relaxation times in seconds. Choose only times supported by ramp, recording duration or frequency bandwidth. Compare several grids on an independent hold, including the actual assembly dwell. The current fixed-time spectrum estimates amplitudes. Automatic time-temperature superposition is open.

For a linear ramp interval with z = Δt/τᵢ the shear memory updates as qᵢ ← exp(−z) qᵢ + Δγ [1−exp(−z)]/z. Shear stress is G∞ γ + Σ Gᵢ qᵢ. For dynamic tests set x = 2π f τᵢ. The storage modulus is G∞ + Σ Gᵢ x²/(1+x²) and loss modulus is Σ Gᵢ x/(1+x²). Equal absolute MPa residuals are used for storage and loss, so inspect small losses separately. The solver enumerates nonnegative active sets. It rejects unresolved systems and needs a positive plateau.

The relative shear weights are Gᵢ/G₀, with G₀ = G∞ + Σ Gᵢ. The export assumes zero bulk relaxation and uses **MODULI=LONG TERM** on the [hyperelastic card](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEKEYRefMap/simakey-r-hyperelastic.htm) when time dependence is enabled. Mullins acts on the long-term response in this combination. The backbone determines the absolute shear modulus used by Abaqus. Relative terms rescale accordingly. The app flags more than 5% mismatch between the fitted equilibrium moduli as a screening aid. Reconcile any material mismatch against uncertainty. A measured finite bulk modulus must be checked under the actual confinement.

Use a [time-domain viscoelastic](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEMATRefMap/simamat-c-timevisco.htm) analysis such as [Visco](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEKEYRefMap/simakey-r-visco.htm) in Standard with physical elapsed times. Use small increments during rapid changes. Halve them until changes in important force and shape outputs fall below the numerical budget. Preserve all state through assembly, dwell and pull-out. Validate another strain amplitude and service speed. If time constants or stress decay fractions depend on strain level, examine nonlinear networks before adding more linear terms.

## What the solver reproduced

The [three-cube shear test](abaqus_link/history/model.inp) uses [fitted includes](abaqus_link/history/material.inp). Its four steps are a 0.1 s ramp, 100 s hold, 0.1 s partial return and 100 s recovery. Full shear is 1 for the softening and combined specimens, 0.01 for the viscoelastic reference. All inputs are synthetic. The positive Z face can move in Z. This allows the hybrid element pressure to resolve while the prescribed displacements impose simple shear. Check the solver message file for zero pivots. The three independent cubes produce expected disconnected-region warnings.

- The Abaqus/Standard 2024 maximum absolute difference on 240 frames was below 0.000000046 MPa for the Mullins-only nominal stress versus an independent error-function calculation.
- The small-shear viscoelastic response stayed within 0.000000055 MPa of the linear ramp solution.
- Combined shear stress after the last hold was 0.1386393 MPa, within 0.0000019 MPa of the softened equilibrium limit. This verifies recovery toward equilibrium in this example. The combined transient has no independent finite-strain reference in this check.

Review the [frame-by-frame results](audit/history_checks.csv). To reproduce, copy both input files to an empty local folder. From that folder run the following commands, replacing the project path if needed.

~~~powershell
abaqus job=history input=model.inp cpus=1 interactive
abaqus python I:\GithubProjects\RUBBER_CALIB\tests\check_history.py history.odb checks.csv
~~~

For semi-crystalline plastics, reinforced stock, creep-dominated service or foams, retain a separate characterization plan. A forced fit to any of these three rubber cards can look accurate on one path and fail on the next.
