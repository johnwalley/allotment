# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## [1.21.0](https://github.com/johnwalley/allotment/compare/v1.20.6...v1.21.0) (2027-01-01)


### Features

* warn in development when the stylesheet is missing ([#1001](https://github.com/johnwalley/allotment/issues/1001)) ([87f257d](https://github.com/johnwalley/allotment/commit/87f257d9feb5ed37642ef7fdb49687122cd29ccf))


### Bug Fixes

* follow wheel scrolling while dragging a sash ([#946](https://github.com/johnwalley/allotment/issues/946)) ([22a03aa](https://github.com/johnwalley/allotment/commit/22a03aa3d075df48b2b369cb60b17478a8bd8dc5))
* keep pane sizes consistent on reset ([#944](https://github.com/johnwalley/allotment/issues/944)) ([7bfcbc0](https://github.com/johnwalley/allotment/commit/7bfcbc070aa4764bbb1ad3177fe0156ac400cd3c))
* keep panes working after Suspense and in StrictMode ([#982](https://github.com/johnwalley/allotment/issues/982)) ([a23dcfe](https://github.com/johnwalley/allotment/commit/a23dcfedee9cd69daee0487c3daf912e417b6ea6))
* keep preferredSize={0} when creating panes ([#940](https://github.com/johnwalley/allotment/issues/940)) ([9668caa](https://github.com/johnwalley/allotment/commit/9668caaf39295fdbd7768802e868efefbd56a0d5)), closes [#911](https://github.com/johnwalley/allotment/issues/911)
* put types first in package.json exports ([#966](https://github.com/johnwalley/allotment/issues/966)) ([6f02d27](https://github.com/johnwalley/allotment/commit/6f02d27f180073c7ffb02b124c0ff60fe44bd41e)), closes [#957](https://github.com/johnwalley/allotment/issues/957)
* use client coordinates for sash dragging ([#887](https://github.com/johnwalley/allotment/issues/887)) ([5ef0e57](https://github.com/johnwalley/allotment/commit/5ef0e5750d8401a01967f63883a2f3235a38f9e4))
* use the current panes and onVisibleChange after a drag ([#981](https://github.com/johnwalley/allotment/issues/981)) ([e62b74b](https://github.com/johnwalley/allotment/commit/e62b74b35d2fe6d7a3e945fd934e6e88e0884313))

## [1.20.6](https://github.com/johnwalley/allotment/compare/v1.20.5...v1.20.6) (2026-10-12)


### Bug Fixes

* call the latest onReset when double-clicking a sash ([#904](https://github.com/johnwalley/allotment/issues/904)) ([b4d9fca](https://github.com/johnwalley/allotment/commit/b4d9fcabb1f8eba27265be55adaf32f7888af001)), closes [#901](https://github.com/johnwalley/allotment/issues/901)
* **sash:** end in-progress drags cleanly on dispose and view changes ([#898](https://github.com/johnwalley/allotment/issues/898)) ([b307433](https://github.com/johnwalley/allotment/commit/b307433a984d1b690e304f7b130efd35d5be28d6))
* **split-view:** resize() no longer crashes when given extra sizes ([#914](https://github.com/johnwalley/allotment/issues/914)) ([2b547d3](https://github.com/johnwalley/allotment/commit/2b547d35802be6247bde28cfff4a86ddb8c80023))

## [1.20.5](https://github.com/johnwalley/allotment/compare/v1.20.4...v1.20.5) (2025-12-19)


### Bug Fixes

* migrate from use-resize-observer to usehooks-ts for React 19 compatibility ([#865](https://github.com/johnwalley/allotment/issues/865)) ([c78f33a](https://github.com/johnwalley/allotment/commit/c78f33a44f26f1829f56762647bd58bb51123770))

## [1.20.4](https://github.com/johnwalley/allotment/compare/v1.20.3...v1.20.4) (2025-06-10)


### Bug Fixes

* stop low priority panels resizing first when visibility of panes is changed ([#857](https://github.com/johnwalley/allotment/issues/857)) ([704f6b5](https://github.com/johnwalley/allotment/commit/704f6b5a133a3a69212e7cd17c77ebc7b5e63bc7))

## [1.20.3](https://github.com/johnwalley/allotment/compare/v1.20.2...v1.20.3) (2025-02-11)


### Bug Fixes

* **deps:** add react 19 as a peer dependency ([da58743](https://github.com/johnwalley/allotment/commit/da587431e288f4d0bc8a49b1b41bc941bcd3d57c))

## [1.20.2](https://github.com/johnwalley/allotment/compare/v1.20.1...v1.20.2) (2024-05-22)


### Bug Fixes

* remove code to initialize dimensions before first paint ([#805](https://github.com/johnwalley/allotment/issues/805)) ([3657e2d](https://github.com/johnwalley/allotment/commit/3657e2df6273c9fae8020561f6fe84c2990ad029))

## [1.20.1](https://github.com/johnwalley/allotment/compare/v1.20.0...v1.20.1) (2024-05-09)


### Bug Fixes

* correct dist exports condition ([#784](https://github.com/johnwalley/allotment/issues/784)) ([90b75d2](https://github.com/johnwalley/allotment/commit/90b75d2adb28f2c046abcdecc7402bd28c50dd92))

## [1.20.0](https://github.com/johnwalley/allotment/compare/v1.19.5...v1.20.0) (2024-01-15)


### Features

* allow customising sash animation duration ([#740](https://github.com/johnwalley/allotment/issues/740)) ([e92b944](https://github.com/johnwalley/allotment/commit/e92b9446d72fc034fc960e0a80901d9137781421))

## [1.19.5](https://github.com/johnwalley/allotment/compare/v1.19.4...v1.19.5) (2024-01-05)


### Bug Fixes

* allow setting id on split-view component ([#752](https://github.com/johnwalley/allotment/issues/752)) ([d23cf34](https://github.com/johnwalley/allotment/commit/d23cf345ab36955e70e617ec8e4c7c413ee6f96f))

## [1.19.4](https://github.com/johnwalley/allotment/compare/v1.19.3...v1.19.4) (2023-12-28)


### Bug Fixes

* improve esm support ([0512d71](https://github.com/johnwalley/allotment/commit/0512d71ae804736f7f133f02a6e068556f8f73cb))

### [1.19.3](https://github.com/johnwalley/allotment/compare/v1.19.2...v1.19.3) (2023-08-23)


### Bug Fixes

* sash-disabled class name typo ([#676](https://github.com/johnwalley/allotment/issues/676)) ([73c2115](https://github.com/johnwalley/allotment/commit/73c211519f8dc7a83034708f3f85068d8ebf3456))

### [1.19.2](https://github.com/johnwalley/allotment/compare/v1.19.1...v1.19.2) (2023-07-17)

### [1.19.1](https://github.com/johnwalley/allotment/compare/v1.19.0...v1.19.1) (2023-07-17)


### Bug Fixes

* forward ref to underlying Pane dom element ([#632](https://github.com/johnwalley/allotment/issues/632)) ([574c1ef](https://github.com/johnwalley/allotment/commit/574c1efcf7c3cc26656a074450a29f16168ac790))

## [1.19.0](https://github.com/johnwalley/allotment/compare/v1.18.1...v1.19.0) (2023-04-25)

### Features

- add support for onDragStart and onDragEnd callbacks ([#576](https://github.com/johnwalley/allotment/issues/576)) ([722e8af](https://github.com/johnwalley/allotment/commit/722e8af9e696d14390dad9d7ffd8b5614d7c58d6))

### [1.18.1](https://github.com/johnwalley/allotment/compare/v1.18.0...v1.18.1) (2023-02-12)

### Bug Fixes

- handle preferredSize correctly if unit is px ([#552](https://github.com/johnwalley/allotment/issues/552)) ([c02f059](https://github.com/johnwalley/allotment/commit/c02f05909b5d9ff18a051beb352ef37ded04f514))

## [1.18.0](https://github.com/johnwalley/allotment/compare/v1.17.0...v1.18.0) (2023-02-02)

### Features

- add classname `split-view-sash-dragging` for top-level container ([#536](https://github.com/johnwalley/allotment/issues/536)) ([a59c774](https://github.com/johnwalley/allotment/commit/a59c774eec366070614bd95033157839139b0263))

### Bug Fixes

- initialize dimensions before first paint ([#526](https://github.com/johnwalley/allotment/issues/526)) ([2706777](https://github.com/johnwalley/allotment/commit/2706777f3a7e84b3f12ad8f9684681e1328041c3))

### [1.17.1](https://github.com/johnwalley/allotment/compare/v1.17.0...v1.17.1) (2022-12-15)

### Bug Fixes

- enable pane content focus on mount ([#404](https://github.com/johnwalley/allotment/issues/404)) ([bfb34cd](https://github.com/johnwalley/allotment/commit/bfb34cd562c96c556871c1739c2eab822b470e84))

## [1.17.0](https://github.com/johnwalley/allotment/compare/v1.16.0...v1.17.0) (2022-08-24)

### Features

- add split-view-separator-border class ([#406](https://github.com/johnwalley/allotment/issues/406)) ([8843ff4](https://github.com/johnwalley/allotment/commit/8843ff450e1021393f839882be5ff17cbe526d0e))

## [1.16.0](https://github.com/johnwalley/allotment/compare/v1.15.0...v1.16.0) (2022-08-16)

### Features

- support disabling separator ([#388](https://github.com/johnwalley/allotment/issues/388)) ([283d01d](https://github.com/johnwalley/allotment/commit/283d01d6d761bc346b3fe871cdda5e81382044bd))

### Bug Fixes

- **deps:** update docusaurus monorepo to v2.0.1 ([#379](https://github.com/johnwalley/allotment/issues/379)) ([586fb5e](https://github.com/johnwalley/allotment/commit/586fb5e0d29313f54a9f7d66674cdbc31f73f58d))

## [1.15.0](https://github.com/johnwalley/allotment/compare/v1.14.4...v1.15.0) (2022-07-29)

### Features

- add stable classnames to child elements ([#375](https://github.com/johnwalley/allotment/issues/375)) ([326f771](https://github.com/johnwalley/allotment/commit/326f771d9c4a3d7dba1fc4f1b1596d50f723a7cd))

### Bug Fixes

- export LayoutPriority as enum and not const enum ([#359](https://github.com/johnwalley/allotment/issues/359)) ([eb5403b](https://github.com/johnwalley/allotment/commit/eb5403b619be3c01fb96502d474e3cefbc508d41))

### [1.14.5](https://github.com/johnwalley/allotment/compare/v1.14.4...v1.14.5) (2022-07-11)

### Bug Fixes

- export LayoutPriority as enum and not const enum ([#359](https://github.com/johnwalley/allotment/issues/359)) ([eb5403b](https://github.com/johnwalley/allotment/commit/eb5403b619be3c01fb96502d474e3cefbc508d41))

### [1.14.4](https://github.com/johnwalley/allotment/compare/v1.14.3...v1.14.4) (2022-07-11)

### Bug Fixes

- export LayoutPriority enum as value not type ([51eb90e](https://github.com/johnwalley/allotment/commit/51eb90e7fd9e8b79787d5a04143d91a327055f7a))

### [1.14.3](https://github.com/johnwalley/allotment/compare/v1.14.1...v1.14.3) (2022-07-11)

### Bug Fixes

- export LayoutPriority enum ([#357](https://github.com/johnwalley/allotment/issues/357)) ([4b85d01](https://github.com/johnwalley/allotment/commit/4b85d01fcd7e46597d5d2a198fb9973f8d6efdfa))
- support removing more than one pane at a time ([#320](https://github.com/johnwalley/allotment/issues/320)) ([8b3b444](https://github.com/johnwalley/allotment/commit/8b3b44497ea9a732c7c7f229701dbe197cc81c64))

### [1.14.2](https://github.com/johnwalley/allotment/compare/v1.14.1...v1.14.2) (2022-06-06)

### Bug Fixes

- support removing more than one pane at a time ([#320](https://github.com/johnwalley/allotment/issues/320)) ([8b3b444](https://github.com/johnwalley/allotment/commit/8b3b44497ea9a732c7c7f229701dbe197cc81c64))

### [1.14.1](https://github.com/johnwalley/allotment/compare/v1.14.0...v1.14.1) (2022-05-25)

### Bug Fixes

- set text-align to initial for sashes ([#307](https://github.com/johnwalley/allotment/issues/307)) ([aef12f9](https://github.com/johnwalley/allotment/commit/aef12f973e310c016bbf99a20f9193320d7bce79))

## [1.14.0](https://github.com/johnwalley/allotment/compare/v1.13.0...v1.14.0) (2022-05-20)

### Features

- apply overflow hidden to panes ([#271](https://github.com/johnwalley/allotment/issues/271)) ([9d8d7c9](https://github.com/johnwalley/allotment/commit/9d8d7c918d1454a849c7c49968a1873259869246))

## [1.13.0](https://github.com/johnwalley/allotment/compare/v1.12.1...v1.13.0) (2022-05-03)

### Features

- add layout priority prop ([#267](https://github.com/johnwalley/allotment/issues/267)) ([f8bb905](https://github.com/johnwalley/allotment/commit/f8bb905085faf85a738e8d4ac5e4899964ef358f))

### Bug Fixes

- onChange prop can now be updated ([#239](https://github.com/johnwalley/allotment/issues/239)) ([ea96c28](https://github.com/johnwalley/allotment/commit/ea96c28c3e99d149774d8e46359eddb439dcd504))

### [1.12.1](https://github.com/johnwalley/allotment/compare/v1.12.0...v1.12.1) (2022-04-11)

## [1.12.0](https://github.com/johnwalley/allotment/compare/v1.11.2...v1.12.0) (2022-04-11)

### Features

- add onVisibleChange callback ([#222](https://github.com/johnwalley/allotment/issues/222)) ([39f9bec](https://github.com/johnwalley/allotment/commit/39f9bec2627b7496ee6270fe3ff67e8a1f90e94e))
- add preferredSize prop ([#229](https://github.com/johnwalley/allotment/issues/229)) ([3be2144](https://github.com/johnwalley/allotment/commit/3be21441660475a5c71c604dbb11ac84630df913))
- avoid unmounting pane with same key which changes position ([#226](https://github.com/johnwalley/allotment/issues/226)) ([f7d077a](https://github.com/johnwalley/allotment/commit/f7d077a1d71d51139ce7386be0538dcdd29c08e1))
- dynamic minSize and maxSize ([#227](https://github.com/johnwalley/allotment/issues/227)) ([d764ebe](https://github.com/johnwalley/allotment/commit/d764ebe241faead5bdecd9311135ff1f39a40935))

### Bug Fixes

- preferredSize should work with defaultSizes ([5398f2f](https://github.com/johnwalley/allotment/commit/5398f2fe6fa466fe6ed05fb3e7ced61745b8ca51))
- use custom onReset callback for programatic reset ([978c0be](https://github.com/johnwalley/allotment/commit/978c0be46b1427056b7ecc0101fe2090720354ad))

### [1.11.2](https://github.com/johnwalley/allotment/compare/v1.11.1...v1.11.2) (2022-04-02)

### Bug Fixes

- defaultSizes should not disable props on Allotment.Pane ([3837d87](https://github.com/johnwalley/allotment/commit/3837d87538089cea6c53635f9a657fcf75296b9e))

### [1.11.1](https://github.com/johnwalley/allotment/compare/v1.11.0...v1.11.1) (2022-03-26)

### Bug Fixes

- visible prop not working as expected ([d06931b](https://github.com/johnwalley/allotment/commit/d06931b7ba37248f4c61f0768d3ba571141b4fdf))

## [1.11.0](https://github.com/johnwalley/allotment/compare/v1.10.0...v1.11.0) (2022-03-09)

### Features

- add prop for setting proportionalLayout ([#179](https://github.com/johnwalley/allotment/issues/179)) ([4f8f68c](https://github.com/johnwalley/allotment/commit/4f8f68c3d2ae99108b97befc5ab787873c7e3f77))

## [1.10.0](https://github.com/johnwalley/allotment/compare/v1.9.1...v1.10.0) (2022-02-20)

### Features

- use className prop on Allotment component ([8e1b6bd](https://github.com/johnwalley/allotment/commit/8e1b6bde537d03318bd441b9dfdb2816c20bfb2c))

### [1.9.1](https://github.com/johnwalley/allotment/compare/v1.9.0...v1.9.1) (2022-02-20)

### Bug Fixes

- respect visible prop on initial render ([5daeeaf](https://github.com/johnwalley/allotment/commit/5daeeafdc50c810ade14f02492bb73ad343164fc))

## [1.9.0](https://github.com/johnwalley/allotment/compare/v1.8.0...v1.9.0) (2022-02-10)

### Features

- add className prop to Allotment.Pane ([#108](https://github.com/johnwalley/allotment/issues/108)) ([9486638](https://github.com/johnwalley/allotment/commit/94866382d2580220a3502f8194c18eb93cd721ec))

## [1.8.0](https://github.com/johnwalley/allotment/compare/v1.7.0...v1.8.0) (2022-02-08)

### Features

- add onReset callback ([#154](https://github.com/johnwalley/allotment/issues/154)) ([904a8e6](https://github.com/johnwalley/allotment/commit/904a8e6acbf3692b4f2cb7fa102799872c70243d))
- add resize method to component instance ([#121](https://github.com/johnwalley/allotment/issues/121)) ([d25bd91](https://github.com/johnwalley/allotment/commit/d25bd91bde05c33bdebf586868a38a03056d8d57))
- add visible prop to Pane ([#137](https://github.com/johnwalley/allotment/issues/137)) ([3b0542c](https://github.com/johnwalley/allotment/commit/3b0542c24165c0cb054ee12a682c1b153a2de5ad))

## [1.7.0](https://github.com/johnwalley/allotment/compare/v1.6.0...v1.7.0) (2022-01-22)

### Features

- separator color which works better on light and dark backgrounds ([a769262](https://github.com/johnwalley/allotment/commit/a769262de79658cda4866edbafe4ffb8e5f0773a))

### Bug Fixes

- call cancel hover after pointer up ([#129](https://github.com/johnwalley/allotment/issues/129)) ([b9a6e5f](https://github.com/johnwalley/allotment/commit/b9a6e5f10f89298e9935f14c9d52f63ec8527e2c))

### [1.6.0](https://github.com/johnwalley/allotment/compare/v1.5.2...v1.6.0) (2022-01-16)

### Bug Fixes

- allow changing order of panes ([cc38223](https://github.com/johnwalley/allotment/commit/cc38223e3f4315f61a50126630170c25ab8b5e1f))

### [1.5.2](https://github.com/johnwalley/allotment/compare/v1.5.1...v1.5.2) (2022-01-15)

This release was published without any updates and should be skipped.

### [1.5.1](https://github.com/johnwalley/allotment/compare/v1.5.0...v1.5.1) (2022-01-02)

### Bug Fixes

- set css custom variables if touch device detected ([2eb8c38](https://github.com/johnwalley/allotment/commit/2eb8c387009f013bd0440b83f4a41a53277c76ff))

## [1.5.0](https://github.com/johnwalley/allotment/compare/v1.4.2...v1.5.0) (2021-12-26)

### Features

- enable sash size to be customised in code ([#101](https://github.com/johnwalley/allotment/issues/101)) ([f177e48](https://github.com/johnwalley/allotment/commit/f177e48bdf4e12533b8e5dcdd76cd94802c83710))

### [1.4.2](https://github.com/johnwalley/allotment/compare/v1.4.1...v1.4.2) (2021-12-24)

### Bug Fixes

- replace remaining uses of sizes with defaultSizes ([cf5e2c1](https://github.com/johnwalley/allotment/commit/cf5e2c1dd77dd5a3edc4bd6f903acb824a90ed39))

### [1.4.1](https://github.com/johnwalley/allotment/compare/v1.4.0...v1.4.1) (2021-12-05)

### Bug Fixes

- defaultSizes needs to be used ([#77](https://github.com/johnwalley/allotment/issues/77)) ([cd2eae1](https://github.com/johnwalley/allotment/commit/cd2eae13116af91af00846e212452287cfb7c607))

## [1.4.0](https://github.com/johnwalley/allotment/compare/v1.3.0...v1.4.0) (2021-12-05)

### Features

- increase sash size on touch devices ([#66](https://github.com/johnwalley/allotment/issues/66)) ([20ab7d9](https://github.com/johnwalley/allotment/commit/20ab7d93ab836af864a67531b3c5c1244e23a3b8))

## [1.3.0](https://github.com/johnwalley/allotment/compare/v1.2.0...v1.3.0) (2021-12-03)

### Features

- add defaultSizes prop and deprecate sizes prop ([#72](https://github.com/johnwalley/allotment/issues/72)) ([2ece9ce](https://github.com/johnwalley/allotment/commit/2ece9ce2f8142d1c28b5394743d73f920f4489e2))
- add imperative reset method ([#69](https://github.com/johnwalley/allotment/issues/69)) ([aceb88f](https://github.com/johnwalley/allotment/commit/aceb88f2de9e454dfce2ccd35bc4e23c8d8e3cb7))

### Bug Fixes

- distribute space evenly when adding a pane ([#58](https://github.com/johnwalley/allotment/issues/58)) ([6feb767](https://github.com/johnwalley/allotment/commit/6feb767cb8a289f5c167ae981b435e4c02f50215))

## [1.2.0](https://github.com/johnwalley/allotment/compare/v1.1.0...v1.2.0) (2021-10-03)

### Features

- support setting initial sizes ([#14](https://github.com/johnwalley/allotment/issues/14)) ([b07415e](https://github.com/johnwalley/allotment/commit/b07415e0539ca28f123a143c88aa28de7ec80b75))

## [1.1.0](https://github.com/johnwalley/allotment/compare/v1.0.1...v1.1.0) (2021-09-30)

### Features

- set props on children ([#9](https://github.com/johnwalley/allotment/issues/9)) ([180ed52](https://github.com/johnwalley/allotment/commit/180ed52bced6d74860142092f27800728896d97e))

### Bug Fixes

- center sash ([#12](https://github.com/johnwalley/allotment/issues/12)) ([d2b7486](https://github.com/johnwalley/allotment/commit/d2b74867dae30ae05f3f20f4d4a29cc8ebc7a9e7))

### [1.0.1](https://github.com/johnwalley/allotment/compare/v1.0.0...v1.0.1) (2021-09-24)

### Bug Fixes

- remove requirement to use Allotment.Pane if using refs with children ([93a30bb](https://github.com/johnwalley/allotment/commit/93a30bb58c9d12b1a3b4a441f57613aea79e7923))

## 1.0.0 (2021-09-23)

### Features

- basic functionality ([#1](https://github.com/johnwalley/allotment/issues/1)) ([36b4442](https://github.com/johnwalley/allotment/commit/36b44425f9ea8d6d18e2e74cabfbc9813c52c0fd))
