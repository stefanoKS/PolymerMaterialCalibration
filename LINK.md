# Abaqus link for CLD and deformation shape

**Use one physical coordinate system, one loading history and two separate error limits.** CLD means compression load–deflection here. Use total force in N for a part or force per loaded length in N/mm for a uniform profile. N/mm for the latter is force divided by length along the extrusion. The slope of load versus closure has different meaning.

Open [CLD & shape](correlate.html) to inspect the solved example. Select Penalty and Direct and change the deflection under Tracked shape. No license is needed to replay results. Running new analyses requires licensed Abaqus and a suitable local model. The app stays offline. A local script bridges the browser and the solver.

## Interpret weatherstrip compression

For a flat tool moving normal to its face, the surface pressure acts in the closing direction. Tangential traction has no direct component along that normal. Friction can still change the measured normal force by changing slip, bending and fold sequence. For an inclined or curved tool, project both normal and tangential tractions onto the closing axis. Compare the signed work-conjugate tool reaction with the measured axis and convert resistance to the same sign in both histories. A force difference between frictionless and frictional runs is a sensitivity result.

1. Reproduce the carrier, wall thickness and assembly state. Include large deformation, opposing wall contact and the actual closing path. Reproduce venting and speed if air may be trapped. Check [the weatherstrip test plan](TEST_PLAN.md).
2. Compare tool reaction RF and local closure, then contact footprint and fold onset at common gaps. Plot CPRESS, frictional CSHEAR components and CSLIP on the relevant contact pair. Inspect sticking as well as sliding. The [Abaqus/Standard contact diagnostics](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEITNRefMap/simaitn-c-contactdiagnostics.htm) show the distinction. Verify the output names for the formulation and installed release.
3. At the crest, shoulder and root, sample stress S and logarithmic strain LE at integration points on both sides of the wall. Use local wall-tangent and through-thickness directions at the deformed location. Compare the tangential normal stress and strain through the thickness and the tangent–normal shear stress. A strong strain gradient supports bending. A global S12 contour can mix rotated normal stresses with shear. Check mesh convergence through the wall. Contact shear and internal shear are separate quantities.
4. Change one input at a time, starting with wall thickness within tolerance, support compliance and measured friction bounds. Compare force, marker motion and contact sequence, including self-contact. Match a second specimen or condition with the final parameters held fixed. The CLD comparison tool reads loads and marker coordinates. Inspect the stress and contact fields separately in the ODB.

## 1. Make the bench result reproducible

1. Define the response in advance. Specify load direction, datum, preload, target installed gap, speed, conditioning, rest time, temperature, lubricant, production lot and number of prior cycles. Separate virgin assembly, stabilized cycles and pull-out after dwell. Record the entire history. Choose total force for short, nonuniform or end-dominated parts. If using N/mm, verify force scales with loaded length on two or more lengths. Record clamp engagement and free ends.
2. Select the 500 N or 5 kN Autograph using the [range check](guide.html#load-range) on total measured N before normalization. Include fixture loads and check the lowest useful force. Measure the separation between both tools with local displacement gauges or calibrated optical targets. Check parallelism under load. A rigid blank trace can quantify load-train compliance. When only crosshead readings are available, correct with the blank at matching force and orientation and verify against local measurements. Do not subtract compliance twice. Reproduce seating and the corresponding gap in the FE model. Keep offsets traceable. Never shift curves until their peaks line up.
3. Photograph or scan the unloaded geometry with fixturing datums. Measure thickness, radii, initial clearance, free curvature, support compliance, coating, carrier and local gaps. Record as-fitted geometry before moving the tool. Use a side camera perpendicular to the measured plane with distortion and scale calibration in that plane. Use stereo DIC or another 3D method where motion leaves the plane. A cut end can deform differently from an interior section.
4. Track identifiable material points around walls, hinges, lips, crests and contact transitions. Avoid applying marks inside a friction interface. Include multiple non-collinear points and stationary fixture references to quantify drift. Use a fixed transform from unloaded tool datums for all frames. Save measured positions in mm, including any motion of a moving support. Do not align each deformed shape independently. A silhouette is a geometric boundary, and its material point can change in contact. The current tool scores corresponding landmarks. It does not automatically register photographs or match unrelated contours.
5. Record continuous force and local closure with a common timing trigger. A suggested imaging pilot is 0%, 25%, 50%, 75%, 100% of working closure plus frames just before and after every fold, snap or first contact. Compare at matching elapsed time too when rates matter. Use replicate parts to establish measurement spread. Reserve a separate part, rate or lot as a blind validation case before ranking.

## 2. Build and exchange the data

Use [machine trace](templates/trace.csv) and [camera](templates/camera.csv) templates for one strictly increasing branch. Under **Build test CSV from camera and machine**, provide the measured time offset such that machine time = camera time + offset. The page interpolates force and closure to marker times, retains intervening machine samples and downloads a merged file. Both clocks must have consistent scale and all frames must be within range. An optional z_mm column enables 3D. Measure clock drift independently.

Alternatively use the [2D](templates/shape.csv) or [3D](templates/shape3d.csv) layout directly. The following numbers illustrate the layout only.

~~~csv
deflection_mm,force_N,point,x_mm,y_mm
0,0,LIP,4,10
0,0,WALL,8,4
0.5,12,-,-,-
1,25,LIP,4.2,9
1,25,WALL,8.3,3.8
~~~

Use mm and **total N** in both files. Repeat the identical force for every marker at one closure. Use a dash for each point field on force-only stations. Match marker IDs exactly. Input limit is 50,000 rows per file. Use a consistent fixed registration and representative marker set across the test. Split unloading, holds and repeated closure into separate histories. For time or reversal phases use [Part forces](index.html#forces) with paired values on a common independent variable and inspect the full ODB. This extractor covers monotonic tool travel only.

## 3. Choose the model from the geometry and experiment

| Item | Starting setup in Abaqus/Standard | Check before accepting |
|---|---|---|
| Long uniform extrusion | Test a plane-strain slice, CPE4H for dense nearly incompressible rubber, defined out-of-plane thickness. | Compare against a finite 3D length and measured end effects. Use generalized plane strain or 3D if axial strain matters. |
| General assembly | 3D, measured shape, large deformation on. Try C3D8H in compact rubber where meshing permits. Use axisymmetry only for truly axisymmetric response. | Compare mesh and formulation near folds, tight radii and contact. Use full geometry when symmetry could hide a buckling mode. |
| Sponge, dense surface, voids | Distinguish a hollow solid profile from cellular rubber. Measure density, transverse strain and volume change. Use measured pressure response and an appropriate compressible model for foam. | A free cavity, trapped gas and vented hollow profile are different boundary conditions. Model a separate skin only when thickness and behavior are supported by the surface study. Hyperfoam fitting is still open. |
| Metal reinforcement | Separate section and real thickness. Use an elastic or plastic [metal include](metal.html). Account for forming state and prestrain. | Check clip-only load, bending, springback and attachment compliance before the assembly. Verify bond, sliding or separation at the actual interface. |
| Tools and fixtures | Rigid reference points when stiffness is justified. Otherwise include compliance. Displacement control, actual alignments and restraints, NLGEOM on. | Check reaction balance, rotation, attachment seating, free slip and measured tool gap. A rigid tie across a sliding contact can overstate CLD. |
| Contact | Finite sliding, surface-to-surface where appropriate, hard normal response and separation. Add self-contact where lips can meet. Use measured substrate, lubrication, pressure, speed and dwell effects for tangential response. | Inspect CPRESS, COPEN, slip, stick and onset. Compare default penalty with an appropriate stricter constraint. Check penetration and overconstraints. A tighter method can be harder to converge. |
| Step and history | Static, General for a rate-independent loading branch. Use Visco with real physical seconds for time dependence. Carry assembly state through dwell and removal. | Monitor ALLIE, ALLSD, ALLAE and contact behavior. If dynamics are needed, check kinetic energy, inertia and rate distortion. Do not use numerical damping to calibrate a physical loss. |

Reference the Abaqus guidance on [nearly incompressible rubber](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEMATRefMap/simamat-c-hyperelastic.htm), [contact formulation](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEITNRefMap/simaitn-c-contactpairform.htm), [constraint enforcement](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEITNRefMap/simaitn-c-contactconstraints.htm) and [friction](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEITNRefMap/simaitn-c-friction.htm). The cited web manuals may be newer than the installed solver. The examples here were solved in 2024.

## 4. Connect the material and the model

1. Export a selected [rubber](index.html), [history](history.html) or [metal](metal.html) card. Keep an immutable original. Assemble approved cards for distinct materials in [Library](materials.html) and save one material.inp with unique material names. Check that each section references the exact material name. The demonstration prefix DEMO_ flags synthetic cards. Use consistent mm, N, MPa and s throughout.
2. In CAE name the driving platen reference point set RC_LOAD. Use the constrained motion DOF, normally negative global Y for closing. Optional RC_BASE is the lower tool RP. Use a set of driven nodes only if they share the same prescribed translation. Never include both a coupled face and its controlling RP. Make RC_TRACK a set of the part nodes corresponding to the measured landmarks. Record a [mapping file](templates/markers.csv) of instance,node,point from each mesh. The [assembly example](abaqus_link/contact/points.csv) illustrates this. Keep the physical points fixed through remeshing.
3. Name the continuous closing step CLOSE. Request [nodal field output](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEOUTRefMap/simaout-c-dboutput-nodaloutput.htm) U and RF at every increment for relevant sets, including the start and end. Use global untransformed components. The simple example requests the entire model. Scope these requests for large jobs. Also request material and contact diagnostics. Check initial, final and intermediate frames.
4. Use Job → Write Input. In a working copy of the standalone input replace the selected material definition blocks with one model-level include after the assembly and before the first step. Preserve unrelated interactions, sections, amplitudes and other materials. A subsequent CAE write can overwrite manual changes. Keep the edited deck as the run source or automate the same change in the CAE model.

~~~text
*INCLUDE, INPUT=material.inp
~~~

Within the applicable step request at minimum the following fields.

~~~text
*OUTPUT, FIELD, FREQUENCY=1
*NODE OUTPUT
U, RF
~~~

5. Run a trusted local deck with [run.py](abaqus_link/run.py) from the project root, with ordinary Python 3 and the Abaqus launcher on PATH. Use a fresh output folder per job. The runner stages the deck, material, mapping and extractor, records hashes and options, checks completion, invokes Abaqus Python, and creates candidate.csv. Other external files or subroutines need a separately managed job. The example below is self-contained.

~~~powershell
python abaqus_link/run.py abaqus_link/contact/assembly.inp abaqus_link/contact/material.inp runs/first --step CLOSE --base PAD-1:RC_BASE --track PAD-1:RC_TRACK --map abaqus_link/contact/points.csv
~~~

For an already completed ODB, run the [read-only extractor](abaqus_link/extract.py) with the matching Abaqus release. The following example assumes ordinary named sets. Change them to match the model.

~~~powershell
abaqus python abaqus_link/extract.py part.odb candidate.csv --step CLOSE --axis 2 --sign -1 --load RC_LOAD --base RC_BASE --track RC_TRACK --map points.csv --plane xy
~~~

The bridge uses d = sign × (mean Utool − mean Ubase), F = sign × Σ RFtool. Omit the base only if fixed. Choose global axis 1, 2 or 3 and sign +1 or −1 so closure and resisting reaction have the intended signs. No automatic force or gap shift occurs. Displacements include earlier steps. Verify a hand-read frame before ranking. Positions are original nodal coordinates plus displacement. Choices xy, xz and yz project onto the first and second output columns, with xyz retaining all three. Default IDs P followed by node label work for the examples. Assembly set names take precedence. Use INSTANCE:SET to disambiguate. The bridge assumes Cartesian translations, stationary global axes and a completed time-domain step. Rotating tools, applied-force control, local coordinate systems, offsets of shell surfaces, axisymmetric interpretation or drives at an angle require a reviewed transformation or another extraction.

## 5. Compare and reduce error

Select one measured CSV and one or more exported candidates. Keep geometry definitions, coordinate registration, units, output intervals, symmetry convention and load history consistent. The page supports two conventions.

- For full parts, use **N** and multiply the FE reaction by any missing symmetry factor. A half-width model may need 2. Symmetry must reproduce the actual mode. An axisymmetric reaction already representing a full revolution must not be multiplied by 2π again.
- For uniform profiles use **N/mm**. Divide measured total force by physical loaded length. Divide simulated reaction times the selected multiplier by represented model length. Example, 250 N over 100 mm and 1.25 N for a half-width 1 mm slice with multiplier 2 both give 2.5 N/mm. A symmetry cut along length must not be counted in both the effective length and multiplier. Never divide marker coordinates or deflection by length.

The tool integrates squared force differences over the common test stroke on the union of both piecewise-linear grids. It reports absolute RMS, RMS divided by measured peak, peak force and shift, force at target closure, and maximum local force error. It rejects missing range coverage except for a 10⁻⁶ × max(1, final closure in mm) numerical endpoint allowance. Shape is the square root of the mean over loaded stations of the mean squared Euclidean distances of matched markers at that station. The first station is reserved for registration and excluded from loaded RMS. Include an unloaded baseline. The worst marker includes that baseline. All dimensions are scored even when plotting a 2D projection. Inspect missing points and sampling changes.

**Candidate score** = max(force RMS / force tolerance, shape RMS / shape tolerance). A result ≤ 1 meets both RMS targets. It can still fail on peak position, contact order, residual shape, a wrong fold or local leakage path. Set separate functional limits for those. Define tolerances in physical units from requirements and measured repeatability before ranking. Synthetic example thresholds are illustrative. If measurement scatter is comparable to the allowed error, improve the experiment before fitting more parameters.

### Diagnostic sequence

1. Check scaling, sign, contact onset and unloaded marker positions. A constant horizontal offset suggests the gap or preload. A proportional force-only error suggests unit thickness, length, symmetry or stiffness.
2. Run coarse, intermediate and refined meshes with fixed geometry and material. Concentrate elements through thin walls, curved hinges and contact bands. Refine time increments independently. Compare successive CLD and marker changes at the same stations. A suggested numerical allocation is below 10% of each allowed RMS and local error for two successive refinements. Check the fold and contact pattern on every run. This is an engineering budget, not a solver requirement.
3. If shape is wrong, check constraints, friction, geometric tolerances, local buckling, self-contact, fixture compliance and anisotropy. If shape matches but high compression is stiff, check confinement, bulk response, trapped air, wall thickness and pressure-dependent friction. If speed or dwell matters, validate the time spectrum and thermal conditions. If cycles matter, test virgin versus softened response and permanent set.
4. Compare parameter perturbations within measured uncertainty. Keep independently measured properties fixed when possible. If two parameters change force and markers in the same way, add a discriminating experiment such as lubricated versus service contact, a different confinement or an independent relaxation test. Freeze the winning parameters and run the blind physical cases without retuning.

## 6. Reproduce the comparison or run a bounded study

Use Node.js 20+ for the optional [study script](abaqus_link/study.js). The first command replays stored results. The second stages a numerical scan for inspection. The third launches three Abaqus jobs using a licensed installation. Run each in a fresh folder. Review all decks and parameter bounds before enabling solver runs. Reopen the resulting comparison.json on the CLD page.

~~~powershell
node abaqus_link/study.js abaqus_link/contact/replay.json runs/replay
node abaqus_link/study.js abaqus_link/contact/scan.json runs/preview
node abaqus_link/study.js abaqus_link/contact/scan.json runs/scan --solve
~~~

Copy [scan.json](abaqus_link/contact/scan.json) and the [material template](abaqus_link/contact/neo.template) to define a study. Paths are relative to the settings file. Replace marks like {{C10}} with bounded trial values through the parameters object. Either a deck or material can be parameterized. The [paired contact settings](abaqus_link/contact/study.json) demonstrate using distinct decks. Keep numerical convergence studies separate from material identification. This finite search finds the best supplied candidate. It does not establish a global optimum.

### Evidence from the installed solver

The [analytical strip](abaqus_link/contact/reference.csv) is a frictionless half-width block in plane strain, 5 mm wide by 5 mm high by 1 mm thick. Its bottom can slide laterally. A rigid flat punch closes 1.5 mm. For axial stretch λ = 1 − d/5 and G = 1 MPa, the ideal width is 5/λ and positive force is 5G(λ⁻³ − λ). Both 25-element decks use CPE4H, the same material, 21 frames and six markers. The default contact pair used penalty enforcement and the solver switched to state tracking for the analytical rigid surface. The direct deck explicitly selects state tracking.

| Abaqus 2024 result | End force, N | CLD RMS, N | Shape RMS, mm |
|---|---:|---:|---:|
| Analytical | 11.077259 | 0 | 0 |
| [Default penalty](audit/contact.csv) | 11.008021 | 0.028120 | 0.005329 |
| [Direct enforcement](audit/direct.csv) | 11.077259 | 0.000000194 | 0.000000138 |

The [assembly and mapped-node variant](abaqus_link/contact/assembly.inp) produced identical extracted data to the direct deck. An independent [3D cube](audit/cube.csv) using a driven face and lower set gave 0.0000174 N CLD RMS. The [three-candidate study](audit/scan.csv) recovered the generating C10 of 0.50 MPa among 0.48, 0.50 and 0.52. Each produced essentially the same shape. The local study [can be reopened](audit/scan.json) in the browser. These extremely small errors describe idealized solver checks. They do not predict production accuracy or establish direct enforcement as universally preferable.
