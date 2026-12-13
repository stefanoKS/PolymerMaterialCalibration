# Rubber Calib · In-house pilot v0.8

**Double-click [RubberCalib.exe](RubberCalib.exe)** on Windows x64. It opens in its own window and uses the installed Microsoft Edge WebView2 Runtime and .NET Framework 4.8. The EXE can be copied on its own. It is unsigned. No installation, server or administrator rights are required on the tested PC. Use **Project → Save project** before closing or switching tools. The supplied data and dimensions are synthetic.

Windows x64 では **RubberCalib.exe** をダブルクリックします。初期画面は模擬データです。作業終了前に **プロジェクト** から保存してください。Ctrl + K でツールを検索できます。

[Verification results](VERIFICATION.md) · [English preview](previews/en-light.png) · [日本語プレビュー](previews/ja-dark.png)

Use **Ctrl + K** to find a tool. The sidebar toggle frees up plot space. The model selector above the main chart and the comparison table control the same active fit and Abaqus material card. Switching display settings leaves the project data unchanged.

[Open the browser version](index.html) in a current browser if preferred. Keep the source folder together for this option. The desktop and browser profiles are separate. Move work between them with saved project files.

## Language and display settings · 言語と表示設定

Select **EN** or **日本語** in the top bar. Use the sun and moon buttons to change the color theme. The app opens in English with a light theme on first use. On narrow screens, open the menu in the upper left to change tools. The browser remembers these two preferences when local storage is available.

右上の **日本語** で表示言語を切り替えます。太陽はライトモード、月はダークモードです。画面が狭い場合は左上のメニューから作業を選びます。初回は英語・ライトモードで開きます。

On **Rubber**, drop a CSV into **Test data** or select **Edit CSV**. Select a series to inspect its curve, then select a model in the comparison table. Hover over the chart or focus it and use the arrow keys to inspect individual measurements. Use **Project** to save the inputs and notes. Save before moving to a different page.

**ゴム** の **試験データ** に CSV をドロップするか、**CSV を編集** で直接入力します。系列とモデルを選び、グラフにマウスを合わせるか、グラフを選択して左右の矢印キーで測定点を確認できます。別ページに移動する前に **プロジェクト** から入力とメモを保存してください。

CSV fields, solver keywords, original feature names and saved files retain their technical identifiers. The [lab guide](guide.html) includes Japanese summaries and fixture descriptions for the English reference chapters.

CSV の列名、ソルバーのキーワード、元の機能名、保存ファイルの識別子は変更されません。[試験ガイド](guide.html) では日本語の要約と治具の説明を確認でき、各章から英語の全文を開けます。

## Weatherstrip CLD · ウェザーストリップの CLD

The [illustrated guide](guide.html#weatherstrip) shows how a hollow wall bends during normal closure. Use the [Autograph range check](guide.html#load-range) for the reported 500 N and 5 kN machines. The example converts 0.02–0.30 N/mm on 100 mm of loaded length into 2–30 N. Enter the actual additional load and independently verified lower and upper limits before evaluating a setup. The planner does not operate the machine or establish equipment safety.

[ウェザーストリップの図解](guide.html#weatherstrip) と [500 N 機・5 kN 機の荷重範囲の確認](guide.html#load-range) を追加しました。表示値は例です。実際の追加荷重、負荷方向別の校正範囲、治具と装置の上限を確認してください。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="previews/seal-dark.png">
  <img alt="Schematic of normal contact and wall bending" src="previews/seal-light.png">
</picture>

## Charts · グラフの操作

Open **Project → Reopen saved project** on the Rubber screen and choose [comparison-demo.json](previews/comparison-demo.json) to inspect three synthetic loading modes. Built-in swatches follow the display theme. A custom color is saved as entered and displayed with a contrast adjustment when needed. PNGs retain the theme at export. Switch themes before saving a second copy.

| Preview | Light | Dark |
|---|---|---|
| Comparison | [Light plot](previews/comparison.png) | [Dark plot](previews/comparison-dark.png) |
| Export | [Light PNG](previews/plot-export.png) | [Dark PNG](previews/plot-export-dark.png) |
| Fixtures | [Light diagrams](previews/fixtures-light.png) | [Dark diagrams](previews/fixtures-dark.png) |
| 残差 | [ライト](previews/residuals-ja-light.png) | [ダーク](previews/residuals-ja.png) |

**ゴム → プロジェクト → 保存したプロジェクトを開く** から [comparison-demo.json](previews/comparison-demo.json) を選ぶと、3 種類の模擬試験を重ねて表示できます。残差グラフと設定は [ライト](previews/charts-ja-light.png) と [ダーク](previews/charts-ja.png) で確認できます。PNG は出力時のテーマで保存されます。

- **Compare** adds test series, fitted models, phases or simulation candidates to the plot. The primary selection still controls the metrics and material export. Dwell time and travel use separate axes. For cyclic tests, the curves follow acquisition order.
- **Style** changes the selected curve’s color, line pattern, width, marker, radius and legend name. Hover over a legend entry to highlight it. Click to hide or show it. Left and right arrow keys move through samples. Up and down select another visible curve.
- **Axes** sets limits, grid, zero lines and label size. Drag a box to zoom, then double-click or press Home to fit. Tracked shapes use equal scales. Their connectors link corresponding marker IDs at the same deflection.
- **Residuals** shows prediction minus measurement in the displayed units. A positive value means the predicted signed value is higher. CLD uses the same aligned deflections as the comparison CSV. Adjusting a chart never recalculates the fit.
- In [Table editor](records.html), use **Compare** to select additional Y columns or **Add CSV files** to overlay measurements on their own X grids. Each file must include the same X and primary Y column names. Check units first. Loading a new working table clears overlays. Only the working table goes into the edited CSV.
- **Save plot PNG** includes the visible curves, legend, axes, source and current limits. Rubber projects and CLD studies also save comparisons and styles in their JSON files. Zoom and manual limits reset on reopening. Other chart settings are temporary.

**重ね合わせ** で試験系列、モデル、工程、解析候補を追加できます。指標と材料出力の対象は基準の選択で決まります。**スタイル** で曲線ごとに色、線種、線幅、記号、半径、凡例名を指定します。凡例にカーソルを合わせると曲線が強調され、クリックで表示が切り替わります。

**軸** で表示範囲、目盛線、ゼロ線、文字サイズを設定します。ドラッグで拡大し、ダブルクリックで全体を表示します。追跡形状は縦横同一縮尺です。**残差** は予測値から実測値を引いた符号付きの差です。

[表の編集](records.html) では **重ね合わせ** から Y 列を追加したり、**比較用 CSV を追加** で複数の試験を比較したりできます。X 列と基準 Y 列の列名、単位をそろえてください。追加データは作業用の表に入りません。現在の表示は PNG で保存できます。ゴムのプロジェクトと CLD の比較ファイルには重ね合わせとスタイルも保存します。開き直すと軸の範囲は自動設定に戻ります。

## Start here

The [Library](materials.html) helps choose a route and combine material cards for assemblies. The [numeric editor](records.html) supports column and time corrections plus custom plots. Save working copies locally before switching pages.

1. Read the [illustrated engineering guide](guide.html) or its source chapters. Two Shimadzu Autographs are available, rated 500 N and 5 kN. Verify the installed cells, usable force intervals, tooling and frame models before selecting a setup.
2. Use [the test plan](TEST_PLAN.md), [specimen preparation and surface study](SAMPLES.md), [pilot runs](pilot_runs.csv), [skin pairs](skin_pairs.csv) and [data templates](templates/). The expanded dense-EPDM pilot contains 116 proposed histories including 9 volumetric and confinement runs. Start with the 17-history screen described in the plan. Select additional blocks according to the application. Stage V is independent validation. Skin pairs are separate.
3. Reduce one branch per specimen in [Prepare](prepare.html). Record both the original export and processing log. Import the combined CSV in [Material fit](index.html). Use [Lab tools](lab.html) for .mcal files, conversions, Prony fitting, friction, paired comparisons, virtual loading and model error checks.
4. Use [Cycles & time](history.html) for Mullins, relaxation and DMA fits. Read [history measurements](HISTORY.md). Use [Metal](metal.html) for linear elasticity and monotonic isotropic hardening after reviewing [coupon and yield conventions](METALS.md).
5. Follow the [Abaqus link and diagnostic workflow](LINK.md). Open [CLD & shape](correlate.html) to replay two contact runs. Try loading [the three-run study](audit/scan.json) via Reopen study. Compare other histories in [Part forces](index.html#forces). Keep a blind test set outside the project used for model choice.
6. Review [reproduction priorities](SOFTWARE.md), the [MCalibration runtime audit](AUDIT.md), [searchable features](coverage.html), [command inventory](audit/commands.csv) and [model inventory](audit/models.csv).

## Scope

Use [Volume](volume.html) with the [closed compression protocol](VOLUME.md). It supports hydrostatic volume ratios or compensated volume losses, closed-die measurements and simultaneous orthogonal gauge strains. Only the hydrostatic routes export volumetric test data. Reconcile K₀ with repeatability and the operating pressure range before using it with the rubber cards.

The goal is an independent in-house workflow. This version supports five dense-rubber hyperelastic laws, Ogden–Roxburgh softening, shear Prony spectra, isotropic elastic and elastic–plastic metal tables, and a scripted connection to a licensed Abaqus installation. Many commercial models and commands remain open. No personal calibration files or production measurements were used. No skin thickness, friction coefficient or grade is assumed. The software has no machine-control connection.

Rubber and Part forces share one JSON format. CLD studies and the materials library each use another. Other workspaces export individual files. Only language and theme preferences use local storage. Save exports before navigating to another page. Archive the raw data, settings, test plan revision, material include, solver deck, outputs and processing history. Do not use a synthetic card for a real part. Reimported CSV files may lose their provenance. Verify all source data.

## Build and check the Windows app

Run `python build_guide.py`, then `python desktop/build.py` from this folder on Windows. The build uses Python 3.10+, Pillow, markdown-it-py, and the inbox .NET Framework x64 C# compiler. It downloads the pinned Microsoft.Web.WebView2 1.0.2903.40 SDK and verifies its SHA-256. Pass a path to a cached .nupkg as the first build argument to build offline. Third-party license and notice files are embedded in the EXE.

The app keeps its WebView2 profile under `%LOCALAPPDATA%\RubberCalib`. Each launch extracts a private copy of the bundled site, serves it locally through a virtual WebView2 host, and cleans up its session folder at exit. External reference links use the default browser. Abaqus runs and external Python scripts still require the corresponding tools and source package.

Run the packaged self-test from PowerShell with `(Start-Process .\RubberCalib.exe -ArgumentList '--self-test' -WindowStyle Hidden -Wait -PassThru).ExitCode`. Success returns 0. The log is `%LOCALAPPDATA%\RubberCalib\self-test.log`. The test uses a separate profile, fits and selects five laws and checks a saved Yeoh file.

## Reproduce the checks

- Run `python tests/reference.py` for the independent numerical comparisons. It needs NumPy, SciPy and Node.js. Run `node tests/desktop.js` with Chrome and playwright-core to exercise the model selector, sidebar, bilingual finder and keyboard controls.

- Run `node tests/weatherstrip.js` with Chrome and playwright-core for the range calculator, total CLD force check and light/dark color handling.

- Run `node tests/charts.js` for comparisons, residuals, styling, zoom, shape scales, chart exports and project recovery. Run `node tests/interface.js` with Chrome and playwright-core for offline language and theme changes, file comparisons, menu behavior and width checks on all 12 views. The Japanese chapter summaries are in `guide-ja.md`. After editing them, rebuild the guide.

- Run `node tests/volume.js` for volume calculations and the schedule. To reproduce the solver evidence, run `node <project>/tests/pressure-deck.js` in a fresh job folder, then `abaqus job=pressure cpus=1 interactive` and `abaqus python <project>/tests/check_volume.py`. Repeat in another new folder with `--test-data` appended to the generator command. Compare with [coefficient results](audit/volume_checks.csv) and [test-data results](audit/volume_data_checks.csv).

- Run `node tests/verify.js` and `node tests/lab.js` with Node.js 20 or later. Optional inputs are documented in [the audit](AUDIT.md).
- The optional browser suite `node tests/browser.js` uses Chrome and playwright-core. It checks imports, project restore, file exports and mobile widths. If the PolymerFEM installation exists in its default location the suite reads its bundled example and library files.
- The local Abaqus/Standard 2024 [verification deck](audit/rc_verify.inp) and [numerical comparisons](audit/reaction_checks.csv) exercise 25 end points. [tests/abaqus.js](tests/abaqus.js) generates the input and reads the resulting .dat. Use a fresh scratch directory and licensed installation for a rerun.
- Rebuild the offline guide with `python build_guide.py` from this folder after editing the source Markdown. Only that build step requires markdown-it-py. The browser has no third-party script dependencies.
- Run `node tests/advanced.js` and optionally `node tests/advanced-browser.js`. The latter needs the same Chrome setup as the original suite. Existing solver data are in audit. The examples in abaqus_link can be regenerated with tests/make_demo.js, tests/make_contact.js and tests/make_history.js. These generators overwrite the associated demonstration files. Keep real projects in separate directories.
- Use ordinary Python 3 for abaqus_link/run.py, and the licensed Abaqus 2024 Python for abaqus_link/extract.py, tests/check_metal.py and tests/check_history.py. The scripts include command examples. Use fresh scratch folders for new jobs.
