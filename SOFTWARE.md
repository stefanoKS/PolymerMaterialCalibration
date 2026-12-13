# Reproducing calibration workflows

## What to reproduce first

Measure reproduction quality on unseen force histories and tracked shapes. Keep the raw files, settings, material card and solver output together so another analyst can reproduce each result.

1. **Baseline delivered here.** Load a common coupon CSV, separate fit and check curves, fit several native dense rubber laws, inspect residuals and export a material include. Check the independent force comparison on compression, insertion, breakaway and withdrawal. No MCalibration code, executables or vendor data are needed by the tool.
2. **Next lab integration.** The current preparation screen supports manual column mapping and branch reduction. Use one real Autograph export to verify the mapping, units, header rows, test speed, phase segmentation and compliance correction. Preserve untouched raw files, specimen metadata and rejection reasons. Never assume stroke is gauge strain. Add repeat overlays, comparisons between lots and uncertainty estimates from resampling specimens.
3. **History.** Fit normalized relaxation from ramp-aware multi-level tests, check a Prony series on held-out histories, then address Mullins softening, permanent set or nonlinear rate dependence when measurements require them. Store measured friction independently. Add failure or wear only with new evidence.
4. **Extend the material library.** Build independent foam and thermoplastic test interpreters, implement published laws, verify homogeneous states and compare full Abaqus fixture simulations. Add custom UMAT/VUMAT development only where native material laws fail a specific target.
5. **Legacy projects.** Inventory model names, data conventions, filters, units, fitted parameters and public export formats using ordinary application functions on a working installation. Use paired input and output examples from the owner. Retain equivalent user workflows with original code. Keep proprietary libraries outside the build. No binary inspection is needed to begin.

## A fair comparison

Use identical blind splits for each application. Start with synthetic curves of known coefficients, then the installed Abaqus rubber benchmark, then one real production lot and a second lot reserved for validation. Retrieve the examples in a scratch directory with `abaqus fetch job=rubberfit*`. Compare `rubberfit_yeoh.inp` and `rubberfit_ogden_n2.inp` with their uniaxial-only variants. The [Abaqus benchmark description](https://docs.software.vt.edu/abaqusv2026/English/SIMACAEBMKRefMap/simabmk-c-rubberfit.htm) documents nominal stress and strain. These are reference data, never material constants for the user's compound.

Keep material law, test history, weighting, units and compressibility fixed for the first comparison. Abaqus uses its own relative stress objective. Different weights or smoothing can change coefficients. Compare predicted curves over the service range before comparing coefficients. Then allow each tool its best model, lock the result, and score withheld part histories. Record analyst minutes, failures, solver time, required libraries and whether a second analyst can reproduce the input file. A tool that cannot reproduce the force history within the engineering tolerance fails regardless of its curve fit.
