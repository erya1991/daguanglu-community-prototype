# Stage03 首版通用样式复测

2026-11-19。9 项样式检查和 4 条操作已通过本地 Web/H5 复测。独立工作区位于 `D:\git\daguanglu-community-prototype-stage03`，分支为 `stage/03-activity-points-prototype`，交付版本为 `4ae6aced` 加未提交工作区成果。样式取自本机 `main@89c9516` 的公共规范第 6.6 节、工作流第 6 节和相应组件。lee 人工验收待执行。

## 逐项结果

| 编号 | 结果 | 实际核对与改动位置 | 可复核的页面 |
| --- | --- | --- | --- |
| 01 | 通过 | 三个 Web 列表采用四列查询。活动的第五项自动换行，日期占满所在列。业务标题由顶部栏承载。账户抽屉缩至 500px 后短字段改为一组，抽屉宽 500px 时实测内容宽也为 500px，696px 宽的流水表在 468px 表格视口内独立横向滚动。样式位于 `web/manager/src/styles/stage03.scss`。 | [活动管理](evidence/STYLE-2026-11-19T09-11-13-576Z/web-activities-1366x768.png)、[积分账户](evidence/STYLE-2026-11-19T09-11-13-576Z/web-accounts-1366x768.png) |
| 02 | 通过 | 三张列表的行操作均实测为蓝字、透明底、零边框。活动、规则、人工调整底部主按钮为蓝底白字，取消在左且整组靠右。键盘 Tab 显示焦点，图片上传时禁用提交，保存时显示加载。两类样式复用 `business-actions.scss`。 | [规则编辑](evidence/STYLE-2026-11-19T09-11-13-576Z/web-rule-edit-1366x768.png)、[人工调整](evidence/STYLE-2026-11-19T09-11-13-576Z/web-adjustment-1366x768.png) |
| 03 | 通过 | 活动详情先展示对象、状态和时间，再显示封面、正文和操作记录。版本抽屉先显示当前规则和版本。账户先列可用、占用、待扣回，再进入两类明细。缴费记录先列三笔金额，关联流水和规则可展开。 | [活动详情](evidence/STYLE-2026-11-19T09-11-13-576Z/web-activity-detail-1366x768.png)、[规则版本](evidence/STYLE-2026-11-19T09-11-13-576Z/web-rule-versions-1366x768.png)、[账户详情](evidence/STYLE-2026-11-19T09-11-13-576Z/web-account-1366x768.png)、[缴费记录](evidence/STYLE-2026-11-19T09-11-13-576Z/web-payment-record-1366x768.png) |
| 04 | 通过 | 最小草稿只填写名称、沿用社区即可保存。完善发布时封面、正文、起止时间和地点有红星，启用轮播时排序必填。已锁定社区和来源为只读文本。获取、抵扣页的必填项随方式切换。人工调整缺原因会保留弹窗。住户填写空值或超上限积分时先显示对应错误，关闭后焦点回到输入框。 | [生效规则](evidence/STYLE-2026-11-19T09-11-13-576Z/web-rule-edit-1366x768.png)、[原因校验](evidence/STYLE-2026-11-19T09-11-13-576Z/web-adjustment-1366x768.png)、[缴费确认](evidence/STYLE-2026-11-19T09-11-13-576Z/resident-payment-confirm-390x844.png) |
| 05 | 通过 | 从首页轮播、列表整卡及封面进入同一条活动，可返回原入口。列表显示标题、时间、地点和实际状态。搜索和授权社区沿用原条件。详情可预览封面和正文图。 | [住户活动列表](evidence/STYLE-2026-11-19T09-11-13-576Z/resident-activities-390x844.png)、[住户详情](evidence/STYLE-2026-11-19T09-11-13-576Z/resident-activity-detail-390x844.png) |
| 06 | 通过 | 可用余额及签到放在积分首页首屏，累计值和规则按需展开。明细可选择类型、在“更多”中设置起止日期并单独清除。原缴费入口集中显示可结清金额、积分价值和微信应付，成功后给出核销、积分状态及奖励。 | [我的积分](evidence/STYLE-2026-11-19T09-11-13-576Z/resident-points-390x844.png)、[积分明细](evidence/STYLE-2026-11-19T09-11-13-576Z/resident-ledger-dates-414x896.png)、[缴费结果](evidence/STYLE-2026-11-19T09-11-13-576Z/resident-payment-result-390x844.png) |
| 07 | 通过 | 住户页面采用 12px 内容间距。代表缴费主按钮实测触区 44px、可见色块 32px、字号 14px，位于卡片右下。无效输入关闭弹窗后保留，付款确认取消后保留 1000 分。两种移动浏览器尺寸均检查横向溢出、返回和底部操作。 | [主按钮与金额](evidence/STYLE-2026-11-19T09-11-13-576Z/resident-payment-confirm-390x844.png)、[移动底部与明细](evidence/STYLE-2026-11-19T09-11-13-576Z/resident-ledger-dates-414x896.png) |
| 08 | 通过 | 活动封面及每张正文图各自提供缩略图、预览、移除及上传反馈。故意上传错误格式后可重试，封面和文字保留。住户看图期间下架，预览关闭；旧链接及附件读取均被拒绝。商户上传测试 PDF 后，在同一行看到格式、大小并完成打开与删除。 | [活动图片](evidence/STYLE-2026-11-19T09-11-13-576Z/web-activity-detail-1366x768.png)、[普通附件行](evidence/STYLE-2026-11-19T09-11-13-576Z/merchant-file-row-390x844.png) |
| 09 | 通过 | 已打开 Web 社区房屋档案编辑、账单导入逐行核验和服务分类弹窗，检查次主按钮顺序与对齐。住户服务订单可筛选；商户获准服务类目在标题下自动换行；物业收费查询按“青禾社区”只提供授权小区“青禾花园”。 | [基础档案](evidence/STYLE-2026-11-19T09-11-13-576Z/legacy-space-edit-1366x768.png)、[账单导入](evidence/STYLE-2026-11-19T09-11-13-576Z/legacy-bill-import-1366x768.png)、[服务分类](evidence/STYLE-2026-11-19T09-11-13-576Z/legacy-service-category-1920x1080.png)、[服务订单](evidence/STYLE-2026-11-19T09-11-13-576Z/legacy-resident-orders-390x844.png)、[经营资格](evidence/STYLE-2026-11-19T09-11-13-576Z/legacy-merchant-qualification-390x844.png)、[收费查询](evidence/STYLE-2026-11-19T09-11-13-576Z/legacy-staff-charges-414x896.png) |

## 四条实际操作

| 操作 | 结果 |
| --- | --- |
| 平台新建活动，住户从首页与列表查看 | 通过。保存最小草稿后补齐发布资料，移除并重传正文图。发布确认可取消并保留输入，确认后轮播与列表均可打开。下架后住户旧详情和附件权限即时收回。 |
| 平台与物业分别办理积分业务 | 通过。平台在林悦账户提交有原因的人工调整，1280 分变为 1281 分。切换物业管理员后能编辑活动、查看账户；规则维护和人工调整入口仅向平台管理员开放。独立回归还检查了越权业务调用。 |
| 林悦先缴费、后看积分 | 通过。使用新的验收会话，初始 1280 分，2026 年 12 月账单结清 100.00 元。使用 1000 分抵 10.00 元，微信实付 90.00 元。占用后可用 280 分，正式使用后仍为 280 分，奖励 90 分后可用 370 分、占用 0 分。缴费记录 `S1-PY-000008` 在两端一致。 |
| 明细筛选、返回和旧页面 | 通过。选中“使用”后展开流水，再设置起止日、清除日期和类型。返回后仍为林悦的 370 分账户。六个旧页面的入口、实际尺寸及截图见上表和机器记录。 |

## 主要改动位置

| 范围 | 工程文件 |
| --- | --- |
| Web 活动与积分 | [活动管理](../../../web/manager/src/views/stage03/Activities.vue)、[积分规则](../../../web/manager/src/views/stage03/Rules.vue)、[积分账户](../../../web/manager/src/views/stage03/Accounts.vue)、[图片字段](../../../web/manager/src/components/stage03/ActivityPhotoField.vue)、[布局样式](../../../web/manager/src/styles/stage03.scss) |
| 住户活动、积分及缴费 | [首页轮播](../../../miniapp/packages/portal/PortalPage.vue)、[活动与积分页面](../../../miniapp/packages/stage03/Stage03Page.vue)、[授权图片预览](../../../miniapp/packages/stage03/Picture.vue)、[缴费确认及结果](../../../miniapp/packages/stage01/FeesPage.vue)、[Web 缴费记录](../../../web/manager/src/components/stage01/BusinessDetail.vue) |
| 共用控件 | [Web 按钮](../../../web/manager/src/styles/business-actions.scss)、[移动按钮](../../../miniapp/packages/ui/components/AppButton.vue)、[筛选栏](../../../miniapp/packages/ui/components/FilterBar.vue)、[普通附件行](../../../miniapp/packages/ui/components/FileAttachmentRow.vue)、[商户资格字段](../../../miniapp/packages/service/FieldGroup.vue) |

## 预览与证据

从同一浏览器打开[平台活动管理](http://127.0.0.1:19231/web/?session=stage03-style-review#/community/activities)和[住户首页](http://127.0.0.1:19231/resident/?session=stage03-style-review#/pages/home/index)。首次打开该人工会话时使用原始样例，自动化会话另行生成。重新预览可运行 `npm run preview -- --stage03`。

| 项目 | 实测结果 | 证据 |
| --- | --- | --- |
| 专项浏览器走查 | 6 组通过，25 张截图。使用本机 Edge。Web 为 1366×768、1920×1080；住户及共用移动页面为 390×844、414×896。运行期间记录到 0 个页面异常、0 个外部请求。 | [各组操作与截图索引](evidence/STYLE-2026-11-19T09-11-13-576Z/results.json) |
| 首版浏览器回归 | 6 组通过，覆盖发布/下架、规则与权限、签到、物业抵扣、支付查询恢复及多尺寸。 | [主流程结果](evidence/BROWSER-2026-11-19T09-04-30-797Z/results.json) |
| 业务回归 | 57 项通过，包含 Stage01 缴费及 Stage02 服务主流程和 Adapter。 | [测试结果](evidence/TEST-2026-11-19T09-03-25-164Z/results.json) |
| 构建和类型 | Web、三端 H5、三端微信共 7 类构建通过；住户、商户、物业 3 项类型检查通过。 | [构建命令与返回值](evidence/BUILD_2026-11-19T09-03-25-515Z/build-results.json) |

专项命令为 `node scripts/browser-stage03-style.mjs`。已有回归命令为 `node scripts/browser-stage03.mjs`、`node scripts/verify-stage03.mjs`、`node scripts/verify-builds.mjs --stage03`。本轮完成本地 Mock 技术复测；微信开发者工具交互、真机系统软键盘及安全区表现、lee 人工验收仍待验证。
