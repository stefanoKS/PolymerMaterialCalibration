# Test design for the 500 N and 5 kN Autographs

**Build a modular lab.** Keep one measurement system, one data format and one validation procedure. Change the specimen, constitutive law and contact surfaces with the application. Force is a response of the whole assembly. It cannot be assigned to a rubber compound in isolation.

**Scope of the pilot.** The [run list](pilot_runs.csv) covers a dense-EPDM design for one reference condition. It includes independent simple shear and volume tests plus a blind comparison of the compression load–deflection curve (CLD) and deformed shape. Accuracy must still be demonstrated on fresh parts.

| Question | First measurement | What must agree before using it |
|---|---|---|
| How does the wall stretch? | Uniaxial tension T, planar tension P and equal biaxial B | Nominal stresses and lateral stretches over the actual working range. Check free compression C and simple shear S independently. |
| Does rubber lose volume when trapped? | Hydrostatic pressure and volume KH, then rigid closed-die compression KC | Corrected pressure versus J, die force at two specimen heights and actual groove response. See [volume protocol](VOLUME.md). |
| Will a lip buckle, roll or collapse? | Whole-profile Q with measured wall, cavity vent state and tracked points | The same fold, its onset, contact sequence, CLD and shape, including an unseen lot. |
| Will the installed force decay? | SR shear ramps, R compression holds, relaxed loading and unloading at several maxima | Predict another rate and dwell. Check force after the hold and free recovery separately. |
| Will assembly and pull-out match? | Friction F plus assembly A using untouched surface pairs | Breakaway, sliding, seating and release at the tested speed, squeeze, angle, lubricant and dwell. |

**Start small.** For initial fixture trials use A001–A009, A025–A029 and M082–M084. These 17 histories cover uniaxial, planar, free compression, part CLD and simple shear. Add K100–K108 early if a cavity fills, the compound is trapped or bulk sensitivity is unknown. Include B040–B042 before relying on multiaxial predictions. Add the time, interface and blind routes below before claiming retention accuracy. Low confinement can justify deferring the pressure cell only after a documented sensitivity check.

## First decisions

For a first in-house trial, select **one high-volume production compound and its actual mating part**. Prefer a geometry with known tolerances, a measurable squeeze, a reproducible stop and a visible release event. If production material is unavailable, use a traceable dense black EPDM plaque of one midrange hardness, for example 60 Shore A, to commission the fixtures. Keep its data separate from production.

| Material or construction | Priority experiments | Model route and checks |
|---|---|---|
| Dense vulcanized EPDM and solid rubber | Uniaxial, planar, equibiaxial, free compression, shear, volume, rate and hold, friction | Start with native hyperelasticity. Test unloading, recoverability, strain dependence of relaxation and bulk sensitivity. |
| Hollow dense profile | Same wall material tests plus compression of the complete profile at installed length and orientation | Model the cavity, wall gauge, folds, venting, self-contact and support. A void inside a dense section does not turn the wall material into foam. |
| Cellular EPDM, sponge or coextrusion | Measure density, skin and orientation. Prioritize through-thickness compression with lateral strains, recovery, rate, shear and tension where viable. Test skin and core together and separately if possible. | [Hyperfoam](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEMATRefMap/simamat-c-hyperfoam.htm) for recoverable foam. Check cell collapse, densification, set and venting. Model each coextruded zone and interface. |
| TPE, TPV, TPU | Cyclic tension and compression to increasing maxima, relaxation, unload and delayed recovery at operating temperatures | Test whether the deformation is recoverable. Consider viscoelasticity, permanent set or nonlinear rheology. |
| Rigid or yielding plastics and clips | [ISO 527-2](https://www.iso.org/standard/527-2) tensile, [ISO 604](https://www.iso.org/standard/31261.html) compression, load reversal, rate, creep, shear and bending of the actual clip | Measure transverse strain, yielding, moisture and process direction. Use true stress and plastic strain for appropriate plasticity laws up to uniform deformation. Use inverse identification after necking. Check pressure sensitivity, anisotropy and damage. |

The dense-rubber fit, cyclic and time fits, initial bulk estimate and [metal route](METALS.md) each have separate limits. The reaction-force comparison works for all these part types. Calibrate each formulation, cure and important orientation separately.

## Weatherstrip compression and shear

For a thin hollow bulb under a flat, normally moving platen, start with wall bending, rotation and possible folding. The measured CLD is a structural reaction. Dividing by the loaded extrusion length gives N/mm, a line load. Local contact pressure and material stresses have units of N/mm² (MPa). Do not use the profile CLD as a uniaxial material stress curve.

| What to inspect | Mechanism to test | What would help distinguish it |
|---|---|---|
| Crown, shoulders and roots of a hollow bulb | Normal pressure bends the walls. A bending contribution stretches the outer fibers and shortens the inner fibers. Membrane strain can shift both values. | Track curvature, fold onset, seating and wall-to-wall contact. Compare strains on opposite faces in a local wall direction. [A documented folding design](https://patents.google.com/patent/JP2005178717A/ja) illustrates one geometry. [Bending mechanics](https://eng.libretexts.org/Bookshelves/Mechanical_Engineering/Mechanics_of_Materials_%28Roylance%29/04%3A_Bending/4.02%3A_Stresses_in_Beams) explains the strain gradient. |
| Angled or wiping lip | Bending at the root, stretching, local shear and stick or slip at the tip | Measure normal and tangential reactions separately where possible. Track tip travel and rotation under the installed approach path. |
| Solid pad, trapped foot or bottomed bulb | Direct compression, lateral bulging and possible confinement | Compare free compression to the installed restraint. Check volume sensitivity for a filled groove. A collapsing cavity does not establish the bulk modulus of the rubber. |
| Sponge wall, skin or dense coextruded base | Cell compression, wall flexure, local contact and recovery | Measure each region, density, compression with lateral strain, tension where feasible and recovery. Preserve the working surface. Evaluate a [compressible foam model](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEMATRefMap/simamat-c-hyperfoam.htm) separately from the dense rubber fit. |

**First comparison for a weatherstrip.** Use the actual cross section in its production carrier with the mating contour and installed gap. Record the free and mounted shapes, contact zero, vent pitch, cut-end condition, surface, speed and temperature. Track the crest, both shoulders, roots and any lip tip at matched closures. Synchronize the gauge gap, reaction and camera. Compare first load, unloading, dwell and a repeated cycle separately. Use the specified application speed alongside a slow reference with matched prehistory. [Seal venting research](https://saemobilus.sae.org/papers/modelling-dissipative-effect-seal-air-hole-spacing-size-door-closing-effort-971901) describes why an open-ended cut coupon can behave differently from a complete door seal during fast closure.

**Separate the effects.** Compare the installed surface condition with a controlled low-friction reference using matched sections and the same closure path. Repeat at the real approach angle if it differs from the normal stroke. The difference in CLD includes changes in shape and contact area. It cannot be read as a shear force. A one-axis Autograph cannot separate both reaction components. Use independently calibrated orthogonal sensing for tangential force, or a separate interface test. Measure bonded simple shear for the material response as an independent check. Neither bonded shear nor planar tension alone reproduces a whole weatherstrip.

See the [weatherstrip example and range check](guide.html#weatherstrip), [test versus simulation checks](LINK.md) and [study of CLD, shape and contact pressure](https://www.sciencedirect.com/science/article/pii/S0168874X97819610).

## Choose the Autograph and instruments

There are two Autographs with reported nominal capacities of **500 N and 5 kN**. For each, record the model, frame and load cell serial numbers, certificate and force interval for the actual loading direction, adapters, fixture ratings, stroke, speeds under load, acquisition rate, channels and software. Check drift and repeatability with the mounted tooling. The lower usable force depends on absolute uncertainty, resolution, noise and the error budget for the smallest feature of interest. [Shimadzu’s AGS-V specifications](https://www.shimadzu.com/an/products/materials-testing/uni-ttm/autograph-ags-v-series/spec.html) illustrate model-specific ranges. For example only, a certified lower limit of 1/500 of nominal would be 1 N on a 500 N cell and 10 N on a 5 kN cell. Neither value is assumed for these machines.

1. **Force.** Start by evaluating the 500 N setup for low-force profile CLD, small tensile coupons, relaxation tails, friction and pull-out. Use the 5 kN setup when the projected upper demand leaves insufficient room on the 500 N setup or the tooling requires the larger frame. Verify that it can resolve the low end too. If neither meets the uncertainty budget, evaluate a compatible lower-capacity cell for the low-force test. Do not put that cell through a higher-force part of the history. Validate each friction rig channel separately.
2. **Local displacement.** Start with a fixed, calibrated camera, appropriate optics, diffuse lighting, a scale in the specimen plane and optical marks. Use a video extensometer or digital image correlation (DIC) for full-field qualification. Use opposed local gap probes on the platens to detect tilt. Keep marks away from sliding surfaces.
3. **Mounting.** Build a centered common base with locating features, interchangeable lower nests and a concentric upper connection. Match the actual OEM adapters and load ratings. Keep guided parts from bypassing the force sensor. Measure guide drag with a blank stroke. Avoid transmitting off-axis loads into the cell.
4. **Limits.** Set force and travel limits for the lowest rated component. Qualify stops, clearance, guarding, stored-energy release and interlocks with the responsible machine engineer using the installed manual. [Shimadzu's AGS-V brochure](https://www.shimadzu.com/an/sites/shimadzu.com.an/files/pim/pim_document_file/brochures/25364/c224-e128.pdf#page=14) illustrates model-specific protections. The concepts below are not load-rated drawings.
5. **Expansion.** First qualify both force ranges and add optical measurement, compression, planar and part fixtures. Next add independent normal-load friction sensing and a chamber. Add synchronized radial biaxial loading, a confined-volume instrument, DMA or faster actuator only when the required pressure, temperature or time scales justify them.

### Estimate forces before choosing a cell

Use the [force range calculator](guide.html#load-range). For a uniform profile, multiply both the lowest meaningful line load and the upper estimate by the loaded length. Verify scaling on two lengths before extrapolating. Add a documented allowance for loads on the sensor from the fixture, preload, variation and transient overshoot without counting them twice. Taring the display does not remove a physical load. Stay below the lowest applicable limit of frame, fixture, cell and calibrated range. Check the peak through the entire travel including seating, bottoming and breakaway. If the upper demand is unknown, establish a conservative bound before using a smaller cell.

**Example only.** For 100 mm of profile at 0.02–0.30 N/mm the target is 2–30 N before extra loads. Check the 500 N setup first. For a required feature below its verified low end, assess a smaller cell. Compare a repeatable reference load in the overlapping calibrated range of the two setups before combining results. Record which machine and cell produced each trace.

For a homogeneous coupon, nominal stress in MPa times original area in mm² gives N. The values below are arithmetic examples at **assumed** stresses. Start from supplier limits or pilot data for actual hardware selection. Confinement can raise loads sharply.

| Trial geometry | Assumed response | Estimated axial force |
|---|---|---|
| 4 mm × 2 mm narrow gauge | 3 MPa | 24 N |
| 100 mm × 1.5 mm planar web | 3 MPa | 450 N |
| Ø29 mm cylinder | 5 MPa apparent stress | 3,303 N |
| Same cylinder | 8 MPa apparent stress | 5,284 N, above the machine range |
| 10 mm × 10 mm pad per face | 1 MPa contact pressure | 100 N normal per face, separate from the axial friction force |

For the 450 N example, evaluate the 5 kN setup first. Only 50 N separates the estimate from the 500 N nominal ceiling. To reduce compression load for a nonstandard coupon, scale diameter and height together to preserve shape factor and verify that the material microstructure and surface effects still scale. Record the geometry change. Do not downscale a real part to declare its full-size force.

## Specimens and conditioning

- Ask the supplier to make traceable plaques and molded compression cylinders with production formulation, filler dispersion, cure, post-cure and age. Retain witness parts. For extrusions, compare longitudinal and transverse samples. Keep the as-made skin for friction.
- Plan stock from the [run list](pilot_runs.csv), actual cutter outlines, grip lands, orientation and clamping margins. A double-shear history consumes two matched blocks. Allow extra stock for fixture qualification and rejected coupons. Record which tests share a sheet or extrusion run.
- Follow [ISO 23529](https://www.iso.org/standard/70323.html) for preparation and conditioning. Proposed baseline is 23 °C, after thermal equilibrium, with humidity and elapsed time since cure logged. Control moisture for hygroscopic polymers. Repeat critical cases at measured cold and hot service temperatures and after relevant fluid or ageing exposure.
- Log compound, lot, batch, cavity, process, orientation, mass, density, hardness, surface, lubricant dose, initial dimensions at multiple locations and storage history. Compare witness-part and plaque responses. A hardness match alone does not establish equivalence.
- Use at least three independent coupons per proposed pilot condition. Use five new assemblies per part condition. Reserve a separate production lot for transfer checks. These counts estimate variability. Determine qualification sample size from the spread and the required decision margin.

## Interchangeable jigs

### T · Uniaxial tension

Use [ISO 37](https://www.iso.org/standard/86892.html) or [ASTM D412](https://store.astm.org/standards/d412) as a starting point. Cut a clean dumbbell with a long uniform gauge, center it in self-tightening or pneumatic parallel grips and measure extension between optical marks. [Shimadzu describes suitable rubber grips](https://www.shimadzu.com/an/industries/engineering-materials/rubber/rubber-dumb/index.html). Verify the central strain field and free transverse contraction. Exclude jaw slip, shoulder failure and edge cuts. Preserve the first loading and subsequent loops.

1. **Prepare.** Retain native faces, record extrusion direction and use the complete geometry of one selected die. Measure width w₀ and thickness t₀ at multiple gauge locations without appreciable indentation. Use the original area prescribed by the method. For an irregular witness cut, measure the actual area. Use three independent coupons along the extrusion and repeat the T block transversely where possible. A molded plaque alone cannot verify extrusion anisotropy.
2. **Measure.** Record synchronized time, force, local gauge length L, local width and thickness at the same gauge location. Use a second orthogonal view or independent thickness gauge when estimating J. One camera viewing the broad face cannot determine thickness. Keep displacement, force and strain zeros traceable to the same reference state.
3. **Reduce.** Use nominal strain e = L/L₀ − 1 and nominal stress P = F/A₀ for the rubber fitter. For a homogeneous region with negligible shear, J = (L/L₀)(w/w₀)(t/t₀). Use [the three-strain template](templates/volume_lateral.csv) and the [Volume page](volume.html). An assumed transverse contraction would force the answer. Use measured J to check the assumption. Uniform uniaxial true stress is P(1+e)/J.
4. **Separate histories.** A001–A003 give the baseline. B043–B048 bound tensile rates. B049–B051 carry three increasing maxima with relaxed unloads. M091–M093 measure the stepped virgin equilibrium envelope. V109–V111 reserve a different peak sequence on lot L2. Use fresh specimens per ID. A separate destructive strength run is useful for a failure envelope. Exclude torn, necked or damaged gauge data from the recoverable fit.

### P · Planar tension, also called pure shear

Make two rigid full-width clamping bars with replaceable faces, rounded exits and distributed clamping. A starting web is 100 mm wide, 10 mm clear height and 1–2 mm thick. Add grip lands outside the web. The [width to height ratio of at least 10](https://www.axelproducts.com/hyperelastic/) limits lateral contraction at midspan. Verify transverse stretch near one and uniform axial stretch in the central window. Check bowing, slip and edge tears. Use width × thickness as the original area. Enter this as **planar**.

### B · Equal biaxial extension

Use a purpose-built symmetric radial membrane rig with many grips and equalized radial motion, or an independent two-axis tester. A single crosshead can drive an equalizing mechanism, but its force includes mechanism losses. Qualify the force transformation with independent sensing and verify equal orthogonal stretches, low shear and a uniform central field by DIC. Report **per-direction nominal stress** using the validated rig reduction. Never divide total crosshead force by one ligament area.

For incompressible isotropic rubber in homogeneous unconfined compression, axial stretch is 1 − squeeze. The corresponding equal biaxial extension per axis is **1/√(1 − squeeze) − 1**. Thus 20%, 30% and 40% squeeze correspond to about 11.8%, 19.5% and 29.1% extension per axis. This relates strain states. Do not copy the stresses or count both as independent information. [Abaqus deformation modes](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEMATRefMap/simamat-c-hyperelastic.htm) and [Axel's biaxial discussion](https://www.axelproducts.com/hyperelastic/) give the basis. Local lip stretch can exceed that simple estimate.

### C · Free uniaxial compression and installed squeeze

Use flat parallel polished platens, a centered molded cylinder, measured gap and side-view imaging. Ø29 × 12.5 mm is a useful **trial** geometry for solid rubber if loads permit. Follow the selected [ISO 7743](https://www.iso.org/standard/72784.html) geometry and boundary conditions for a standards run. Method A uses lubricated interfaces on test piece A and B uses bonded interfaces. [ASTM D575](https://store.astm.org/standards/d575) is another compression reference. Separate standards runs from custom FE characterization.

Use a compatible low-friction layer only for the free test. Confirm edge expansion, tilt and barreling. Compare with a second geometry or interface. If friction is material to the result, simulate the platens and compare force and profile, keeping the curve out of homogeneous calibration. Test the actual groove or constrained section separately. Record free side clearance and void fill.

### S · Bonded simple shear

Clamp two matched blocks symmetrically between a central sliding plate and two outer plates. Use bonded faces, a centered tangential load, and local measurement of plate slip. For two equally loaded identical layers use γ = relative shift / layer thickness and τ = total tangential force / (2 × one bonded area). Inspect peel, debonding, bending and nonuniform edges. Use a fixture FE model when uniform shear is doubtful. [ISO 1827](https://www.iso.org/cms/live/live/en/sites/isoorg/contents/data/standard/08/41/84135.html?browse=tc) describes a distinct quadruple-shear method. Simple shear traction belongs in **shear**, never in an Abaqus planar test table.

### K · Closed compression and volume change

Use KH to measure the material response under hydrostatic pressure and KC to check a closely fitting laterally restrained cylinder at two initial heights. Use Q for an actual groove with its real fill, clearance, surface and void conditions. Each answers a different question. The [closed compression protocol](VOLUME.md) covers pressure and force budgeting, corrected local travel, J, bulk stiffness, uncertainty and Abaqus input. Preserve the raw channels and use [the Volume page](volume.html) for reduction.

### R · Relaxation, cycling and residual set

For retention, hold **local gap** constant and record force through the full ramp, dwell, release and recovery. Use a stiff instrumented compression fixture and monitor thermal drift. For long holds, use separate instrumented fixed-gap stations to free the frame. [ISO 3384-1](https://www.iso.org/cms/live/live/en/sites/isoorg/contents/data/standard/08/64/86478.html?browse=tc) addresses compression stress relaxation. [ISO 815-1](https://www.iso.org/cms/live/live/en/sites/isoorg/contents/data/standard/07/49/74943.html?browse=ics) measures residual deformation after release. Neither alone gives pull-out force.

Record the virgin pass, five repeated loops to one selected maximum, the final unloaded dimension and recovery versus time. Compare the last two peaks and loop areas. A proposed stabilization criterion is <2% change in both for two successive comparisons. Extend if drifting, reporting cycle index. Use new specimens for each virgin maximum, rate and dwell. Use a separate ascending-amplitude history to identify softening. Preserve unloading even though the initial fitter uses a single branch.

### F · Friction with controlled normal force

For a vertical Autograph, pull a flat strip of the actual counterface between two opposed replaceable rubber pads. A lower frame carries both pad holders. Apply and measure normal forces independently of axial travel. Instrument lateral force or use a verified equal-force arrangement. Keep the strip vertical, center the tensile load path and avoid guides rubbing on the strip. Use a long enough track for steady sliding and a local marker for onset of actual slip.

- Retain coating, texture direction, roughness, lubricant chemistry, application mass per area, assembly delay and contamination. If a flat coupon cannot reproduce curvature or film behavior, add a representative pin, ring or groove test.
- At a defined normal preload, wait the specified dwell, slide at the target speed, stop for the installed dwell and reverse. Log both normal forces, axial force, local slip, temperature and time. Use fresh tracks or record conditioning and wear. Measure blank drag in both directions.
- For the two sliding faces, **μ = |axial force − signed blank drag| / (N₁ + N₂)** at corresponding times. The nominal pressure per face is Nᵢ/Aᵢ. If a single series sensor measures the same clamping force N acting on each face, the denominator is 2N. For one face use N. Do not double a summed measurement.
- Separate the first breakaway peak at verified slip, steady sliding median over a declared interval and reverse breakaway after dwell. Record any stick-slip. Only transfer trends over the measured pressure, speed, temperature and surface range. Evaluate pressure-controlled data alongside a fixed-gap hold in which normal force can relax.
- [ISO 15113](https://committee.iso.org/standard/41458.html?browse=tc) is the method reference. A [lubricated EPDM study](https://pp.bme.hu/me/article/download/1287/691#page=1) investigated load and speed. A [separate O-ring study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11123291/) illustrates why dwell merits testing. Its compounds were not EPDM. No published friction value should be transferred to this interface without testing.

### A · Actual assembly

Use a bolted datum base and replaceable inserts for the actual hole, boss, groove or flange. Reproduce thickness, chamfer, edge radius, burr direction, roughness, backing compliance, alignment and the installation tool. Use guided axial motion only where the real process does. Measure fixture-to-fixture motion beside the part. Keep the grip away from flexible lips and support a harness as installed. Add a view port or synchronized camera where practical.

1. Measure actual dimensions, squeeze, interference and alignment for each specimen. Use a fresh specimen for a stand-alone compression test.
2. Establish contact zero with a documented low threshold above noise. Run one blank for drag and one stiff reference for compliance. Log axial load and local displacement continuously through the approach and seating motion.
3. Seat at measured production speed. Reproduce tool removal, mechanical stop, float or latched position during the hold. Holding a pusher in place can change retention. Record the assembled geometry, reaction decay where observable, temperature and true dwell.
4. Pull from the service attachment, at the specified angle and removal speed. Separate first motion, peak release, sustained drag and final release. Record rolling, snap-through, tearing or permanent set. If retention means resisting a sustained service load, add a load-controlled creep or time-to-slip test. An extraction peak answers a different question.

## Pilot schedule and data quality

The [editable run list](pilot_runs.csv) is a dense EPDM example for **one surface state at one temperature**. Rows are independent tests. Duplicate and relabel by surface state, orientation, material and temperature as required. Entries such as P0 and V0 are levels to resolve before execution. The file is a planning sheet, never machine commands.

| Stage | Experiments and independent runs | Use |
|---|---|---|
| A · Commission | T 3 + P 3 + C 3 + R 9 + F 6 + assembled compression 5 + insertion/hold/removal 10 = **39** | T and P for initial comparison, C for checking. R at three squeeze levels. F and complete assemblies at two dwells. |
| B · Extend | Biaxial 3 + two more tensile rates 6 + stepped cycles 3 + four friction conditions 12 = **24** | Add compression-equivalent deformation and identify rate, amplitude, pressure and speed effects. |
| M · Material | Simple shear 3 + shear relaxation 6 + relaxed uniaxial, planar and equal biaxial 9 = **18** | Independent shear path, relaxation and equilibrium backbone. |
| K · Volume | Hydrostatic KH 3 + closed die KC at two heights 6 = **9** | Identify bulk response and check confinement, especially for filled grooves. |
| V · Blind | One new friction combination 3 + low and high interference assemblies 10 + new lot assemblies 5 + cyclic tension 3 + new lot CLD and shape 5 = **26** | Freeze inputs before viewing. Separate results by condition. If used for tuning, retire the holdout and reserve a new one. |

The complete example totals **116 planned histories**. Existing IDs are preserved and the blind block is listed last. The count excludes qualification blanks, reference checks, additional directions, temperatures, skin pairs, ageing, sustained-load creep, failure and other materials. Pilot replicates are an initial design choice. Randomize within temperature, day and fixture blocks. Distribute repeats across sheets and cavities. Keep a new part or fresh contact track per history. For long holds schedule staggered starts, log actual time and avoid confounding lot with day.

### Choose the levels

- **Equilibrium and shear.** EQ means step and hold to a declared force-drift criterion at each strain. Base the threshold and time window on sensor drift, repeatability and the application tolerance. If the criterion is missed, retain elapsed time and classify the point as transient. For gamma_lin and gamma_check verify proportional response in small shear. Select SR0 and SR1 as measured local shear rates. The six SR runs give a fit and one combined challenge. To distinguish amplitude and rate, add the two crossed combinations using three fresh pairs each. See [cyclic and relaxation measurements](HISTORY.md).
- **Pressure.** Resolve p_range, q_range, K_rate, K_hold and both heights by the pressure-cell procedure and expected service states. Do not assign the free-compression percentage to a closed die.

- **Strain envelope.** Screen tolerances and preliminary FE principal stretches or use camera measurements. Cover representative extremes with a proposed 10–20% margin on strain magnitude where nondamaging. Recheck local mesh artifacts. An example first pass for 20% working squeeze is 10%, 20% and 30% compressive strain magnitude. Set tensile, planar and biaxial limits from the actual local stretches. Do not use fracture strain as the fitting target.
- **Rate.** Start with a reference nominal strain rate E0, provisionally 0.01 s⁻¹ for a slow baseline. Repeat at a lower and higher rate that bracket measured service rates. For a 25 mm gauge, 0.01 s⁻¹ gives about 15 mm/min gauge extension as an initial command estimate. Verify the achieved local rate optically. Machine speed and local material strain rate have different units.
- **Squeeze and time.** R uses three independent specimens per level. Use a controlled service ramp and hold through the longest intended validation time. If unknown, screen short and long dwells D0 = 10 s and D1 = 3,600 s, then extend to actual service duration. Sample early time densely and store logarithmic checkpoints for reporting. Do not extrapolate one hour to years.
- **Friction.** Set P0 and V0 from contact pressure and local sliding speed. PL, PH, VL and VH bound meaningful service conditions. Stage B changes one factor at a time around center. Stage V tests PH with VH and D1 together. If error suggests interaction, fill in the corners of the 3 × 3 design and hold back fresh combinations. Repeat separately when dry, wet and lubricated states matter.
- **Acquisition.** Choose at least 20 samples across the shortest peak of interest as a pilot rule. A 0.2 mm event at 10 mm/s lasts 20 ms, suggesting 1 kHz for 20 samples, with sensor bandwidth and filtering verified separately. If the installed unit cannot resolve it, use appropriate instrumentation. Slowing a rate-dependent process changes the experiment. Store raw synchronized streams and all filter settings.

### Keep the evidence

Use [run metadata](templates/run_metadata.csv) and [time histories](templates/raw_trace.csv). Preserve the original machine export. Keep force in N, displacement in mm, time in s, temperature in °C, and stress in MPa. For native hyperelastic input use nominal stress = signed force / undeformed area and nominal strain = signed local change / original gauge. A local gap measurement takes priority over stroke. If stroke is unavoidable, characterize frame compliance with the same attachments and apply the measured correction once. A stiff reference cannot correct grip slip or deformation outside the gauge.

Repeat or flag loss of contact, clipping, drift, noisy zero, jaw slip, excessive tilt, early failure or excessive barreling. Keep outliers with the reason for any exclusion. Compare every curve to its replicates, including cycle and specimen spread. Freeze geometry, friction law, material parameters and acceptance criteria before the blind trial. Standards here identify reference methods. Use the complete controlled edition for a formal compliance claim and mark adaptations explicitly.
