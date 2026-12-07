# Stage03 字段访问核对

REQUIREMENTS／PLAN V1.7，2026-12-07。当前12字段组／15视图；本文件按每个当前产品字段映射，不将历史字段计数当作恢复取消字段的条件。业务规则、必填、可见、编辑条件唯一来源为REQUIREMENTS同名六列表行；这里是控件和访问路径索引，不另设业务规则或宣称逐字段人工通过。

活动取消所属社区和日志UI；来源取消接入状态；账户和流水取消来源条件区、占用／待扣回／抵销UI；原快照和历史流水仍保存。技术覆盖见RESULT，原人工结果与2026-12-07七项确认分开，不宣称每个字段都重新人工复验。

| 字段组 | 字段名称 | 控件／展示 | 页面与访问路径 | 实现位置 | 对应验收 |
| --- | --- | --- | --- | --- | --- |
| A01 | 活动编号 | 业务编号／只读 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 活动名称 | 文本／输入框 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 活动封面 | 图片／上传预览 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 活动简介 | 多行文本 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 活动图文详情 | 富文本／图片 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 举办单位 | 文本 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 活动开始时间 | 日期时间／选择器 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 活动结束时间 | 日期时间／选择器 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 活动地点 | 文本／输入框 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 咨询电话 | 手机号／文本 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 发布状态 | 枚举／标签和筛选 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 是否首页轮播 | 开关 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 轮播排序 | 整数／输入框 | Web活动列表新增排序列（0有效，非轮播—）／编辑／详情；住户轮播 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 发布时间 | 日期时间／只读 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 发布人 | 人员／只读 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 创建人 | 人员／只读 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 创建时间 | 日期时间／只读 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 最近修改人 | 人员／只读 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 最近修改时间 | 日期时间／只读 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 筛选关键词 | 搜索框 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 发布状态筛选 | 下拉 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 筛选活动时间 | 日期范围 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 筛选首页轮播 | 下拉 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 删除确认 | 确认弹窗 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 活动状态 | 枚举／只读标签 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| A01 | 活动状态筛选 | 枚举／下拉 | Web活动筛选／两步编辑／只读详情；住户首页、列表、详情 | web/manager/src/views/stage03/Activities.vue；miniapp/packages/stage03/ | A01～05 |
| B03 | 来源编码 | 业务编号／只读 | Web来源筛选／列表／新增更新／详情 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B23 |
| B03 | 来源名称 | 文本／输入框 | Web来源筛选／列表／新增更新／详情 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B23 |
| B03 | 对应业务 | 文本／输入框、只读 | Web来源筛选／列表／新增更新／详情 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B23 |
| B03 | 积分触发条件 | 文本／只读 | Web来源筛选／列表／新增更新／详情 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B23 |
| B03 | 支持计算方式 | 枚举集合／只读 | Web来源筛选／列表／新增更新／详情 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B23 |
| B03 | 最近修改时间 | 日期时间／只读 | Web来源筛选／列表／新增更新／详情 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B23 |
| B03 | 来源说明 | 多行文本／输入框 | Web来源筛选／列表／新增更新／详情 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B23 |
| B03 | 来源关键词 | 搜索框 | Web来源筛选／列表／新增更新／详情 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B23 |
| B03 | 接入方式 | 单一方式／只读 | Web来源筛选／列表／新增更新／详情 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B23 |
| B03 | API接口地址 | 文本／输入框 | Web来源筛选／列表／新增更新／详情 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B23 |
| B03 | 抵扣业务编码 | 业务编号／只读 | Web 积分业务配置→抵扣业务 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B02／B23 |
| B03 | 抵扣业务名称 | 文本／输入框 | Web 积分业务配置→抵扣业务→新增／编辑及规则业务下拉 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B02／B23 |
| B03 | 抵扣API接口地址 | 文本／输入框 | Web积分业务配置→抵扣业务表单／列表详情；缺API／失配错误，保留配置试算但禁止启用 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B23 |
| B03 | 对应业务 | 文本／输入框 | Web 积分业务配置→抵扣业务→新增／编辑 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/deduction-configs.js | B02／B23 |
| B03 | 抵扣业务说明 | 多行文本 | Web 积分业务配置→抵扣业务→新增／编辑 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B02／B23 |
| B03 | 最近修改时间 | 日期时间／只读 | Web 积分业务配置→抵扣业务列表 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B02／B23 |
| B03 | 抵扣业务关键词 | 搜索框 | Web 积分业务配置→抵扣业务筛选 | web/manager/src/views/stage03/Sources.vue；prototype-shared/stage03/source-configs.js | B02／B23 |
| B01 | 规则编号 | 业务编号／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 规则名称 | 文本／输入框 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 规则来源 | 关联选择／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 发放方式 | 枚举／单选 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 固定奖励积分 | 整数／输入框 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 消费金额单位 | 金额／输入框 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 对应奖励积分 | 整数／输入框 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 最低有效消费金额 | 金额／输入框 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 单笔最大奖励积分 | 整数／输入框 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 启用状态 | 开关／标签／筛选 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 生效时间 | 日期时间／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 停用时间 | 日期时间／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 规则版本 | 版本号／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 版本说明 | 文本／输入框 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 最近修改人 | 人员／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 最近修改时间 | 日期时间／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 规则筛选关键词 | 搜索框 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 来源筛选 | 下拉 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 规则状态筛选 | 下拉 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 启停确认说明 | 确认弹窗 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 版本操作人 | 人员／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 版本操作时间 | 日期时间／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 版本修改摘要 | 文本／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 当前规则摘要 | 文本／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 试算有效金额 | 金额／输入框 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B01 | 试算奖励积分 | 整数／只读 | 获取规则筛选／新增更新与只读详情共用摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B01／B03／B08 |
| B02 | 抵扣规则编号 | 业务编号／只读 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 抵扣规则名称 | 文本／输入框 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 适用业务 | 枚举／下拉 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 兑换积分数量 | 整数／输入框 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 抵扣规则摘要 | 文本／只读 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 兑换人民币金额 | 金额／输入框 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 每笔抵扣比例上限 | 百分比／输入框 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 每笔抵扣金额上限 | 金额／输入框 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 最低使用积分 | 整数／输入框 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 试算可结清金额 | 金额／输入框 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 试算可用积分 | 整数／输入框 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 抵扣试算结果 | 计算结果／只读 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 是否启用 | 开关／标签 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 规则版本 | 版本／只读 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 生效时间 | 日期时间／只读 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 停用时间 | 日期时间／只读 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 版本变更说明 | 文本／输入框 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 修改人 | 人员／只读 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 修改时间 | 日期时间／只读 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 业务场景筛选 | 下拉 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| B02 | 规则启用状态筛选 | 下拉 | 抵扣规则页签／新增更新／查看详情／摘要试算／蓝色版本号弹窗 | web/manager/src/views/stage03/Rules.vue；prototype-shared/stage03/rules.js | B02／B03 |
| C01 | Member账号标识 | 业务编号／只读 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 居民显示名称 | 文本／只读 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 关联社区／项目 | 关联显示／筛选 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 关联房屋摘要 | 列表／只读 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 积分余额 | 整数／只读 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 累计获取积分 | 整数／只读 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 累计使用积分 | 整数／只读 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 累计返还积分 | 整数／只读 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 累计扣回积分 | 整数／只读 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 账户最近变更时间 | 日期时间／只读 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 居民关键词 | 搜索框 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 积分余额区间 | 整数范围／筛选 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 参考可抵扣金额 | 金额／只读 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 积分获取方式 | 列表／只读 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C01 | 业务办理入口 | 按钮／页面链接 | Web账户列表／详情；住户我的社区→积分摘要 | web/manager/src/views/stage03/Accounts.vue；miniapp/packages/stage03/ | B04／B24 |
| C02 | 变动类型 | 枚举／标签与筛选 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C02 | 变动积分 | 带正负号整数／只读 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C02 | 变更后余额 | 有符号整数／只读 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C02 | 发生时间 | 日期时间／只读与筛选 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C02 | 来源业务 | 枚举／只读与筛选 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C02 | 关联业务编号 | 业务编号／详情链接 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C02 | 变化说明 | 文本／只读 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C02 | 流水类型筛选 | 多选／筛选 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C02 | 流水时间范围 | 日期范围／筛选 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C02 | 业务编号筛选 | 搜索框 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C02 | 账户所属居民 | 人员／只读 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C02 | 适用规则 | 文本／只读 | Web全部积分明细页签→详情Modal／个人明细原容器；住户明细 | web/manager/src/components/stage03/AccountLedger.vue；prototype-shared/stage03/presentation.js；miniapp/packages/stage03/ | B04／B05／样式06 |
| C03 | 调整对象 | 人员／只读 | 平台账户列表行→调整（仅方向／数量／原因）；历史业务号另按授权查询 | web/manager/src/views/stage03/Accounts.vue；web/manager/src/components/stage03/ | B06 |
| C03 | 当前可用积分 | 整数／只读 | 平台账户列表行→调整（仅方向／数量／原因）；历史业务号另按授权查询 | web/manager/src/views/stage03/Accounts.vue；web/manager/src/components/stage03/ | B06 |
| C03 | 调整方向 | 单选 | 平台账户列表行→调整（仅方向／数量／原因）；历史业务号另按授权查询 | web/manager/src/views/stage03/Accounts.vue；web/manager/src/components/stage03/ | B06 |
| C03 | 调整积分数 | 整数／输入框 | 平台账户列表行→调整（仅方向／数量／原因）；历史业务号另按授权查询 | web/manager/src/views/stage03/Accounts.vue；web/manager/src/components/stage03/ | B06 |
| C03 | 调整原因 | 多行文本／输入框 | 平台账户列表行→调整（仅方向／数量／原因）；历史业务号另按授权查询 | web/manager/src/views/stage03/Accounts.vue；web/manager/src/components/stage03/ | B06 |
| C03 | 调整后余额 | 整数／只读 | 平台账户列表行→调整（仅方向／数量／原因）；历史业务号另按授权查询 | web/manager/src/views/stage03/Accounts.vue；web/manager/src/components/stage03/ | B06 |
| C03 | 调整人／时间 | 人员与时间／只读 | 平台账户列表行→调整（仅方向／数量／原因）；历史业务号另按授权查询 | web/manager/src/views/stage03/Accounts.vue；web/manager/src/components/stage03/ | B06 |
| S01 | 签到日期 | 日期／只读 | 住户我的积分→签到结果／获取明细 | miniapp/packages/stage03/；prototype-shared/stage03/ | B07／B08／B14 |
| S01 | 当前签到状态 | 枚举／状态卡 | 住户我的积分→签到结果／获取明细 | miniapp/packages/stage03/；prototype-shared/stage03/ | B07／B08／B14 |
| S01 | 今日签到奖励 | 整数／只读 | 住户我的积分→签到结果／获取明细 | miniapp/packages/stage03/；prototype-shared/stage03/ | B07／B08／B14 |
| S01 | 签到操作 | 按钮 | 住户我的积分→签到结果／获取明细 | miniapp/packages/stage03/；prototype-shared/stage03/ | B07／B08／B14 |
| S01 | 本次获得积分 | 整数／结果 | 住户我的积分→签到结果／获取明细 | miniapp/packages/stage03/；prototype-shared/stage03/ | B07／B08／B14 |
| S01 | 签到时间 | 日期时间／只读 | 住户我的积分→签到结果／获取明细 | miniapp/packages/stage03/；prototype-shared/stage03/ | B07／B08／B14 |
| S01 | 签到规则版本 | 版本／只读 | 住户我的积分→签到结果／获取明细 | miniapp/packages/stage03/；prototype-shared/stage03/ | B07／B08／B14 |
| S01 | 签到失败说明 | 文本／提示 | 住户我的积分→签到结果／获取明细 | miniapp/packages/stage03/；prototype-shared/stage03/ | B07／B08／B14 |
| G01 | 来源业务类型 | 枚举／只读 | 既有订单／缴费结果及实际获取明细；无来源条件区 | prototype-shared/stage03/；miniapp/packages/service/OrderDetails.vue | B09～B12 |
| G01 | 来源业务编号 | 业务编号／详情 | 既有订单／缴费结果及实际获取明细；无来源条件区 | prototype-shared/stage03/；miniapp/packages/service/OrderDetails.vue | B09～B12 |
| G01 | 本次确认发放积分 | 整数／只读 | 既有订单／缴费结果及实际获取明细；无来源条件区 | prototype-shared/stage03/；miniapp/packages/service/OrderDetails.vue | B09～B12 |
| G01 | 预计获得积分 | 整数／只读 | 既有订单／缴费结果及实际获取明细；无来源条件区 | prototype-shared/stage03/；miniapp/packages/service/OrderDetails.vue | B09～B12 |
| K01 | 来源订单号 | 业务编号／只读 | 实际退款扣回明细及原业务结果；无待扣回页面 | prototype-shared/stage03/；web/manager/src/components/stage03/AccountLedger.vue | B12～B14 |
| K01 | 本次扣回积分 | 整数／只读 | 实际退款扣回明细及原业务结果；无待扣回页面 | prototype-shared/stage03/；web/manager/src/components/stage03/AccountLedger.vue | B12～B14 |
| K01 | 扣回后余额 | 有符号整数／只读 | 实际退款扣回明细及原业务结果；无待扣回页面 | prototype-shared/stage03/；web/manager/src/components/stage03/AccountLedger.vue | B12～B14 |
| P01 | 物业账单编号 | 业务编号／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 缴费发起人Member | 人员／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 关联房屋 | 房屋摘要／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 原账单金额 | 金额／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 既有优惠金额 | 金额／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 本次可结清金额 | 金额／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 积分抵扣启用状态 | 布尔／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 本次可用积分 | 非负整数／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 选择使用积分 | 开关 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 拟使用积分 | 非负整数／输入／滑块 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 最大可抵扣积分 | 非负整数／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 最大可抵扣金额 | 金额／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 拟抵扣金额 | 金额／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 兑换关系摘要 | 文本／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 使用规则版本 | 版本／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 获取规则版本 | 版本／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 微信应付金额 | 金额／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 缴费请求编号 | 业务编号／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 积分处理状态 | 枚举／标签 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 支付处理状态 | 枚举／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 业务核销状态 | 枚举／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 微信实付金额 | 金额／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 账单结清金额 | 金额／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 最终使用积分 | 整数／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 缴费奖励积分 | 整数／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 预计奖励积分 | 整数／只读 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P01 | 异常说明 | 文本／状态说明 | 原住户缴费确认／结果与Web缴费查询核查 | miniapp/packages/stage01/FeesPage.vue；prototype-shared/stage01/payments.js；prototype-shared/stage03/ | B11／B15～B21 |
| P02 | 原渠道退款或冲正号 | 业务编号／只读 | 原缴费撤销结果／使用类中的退回已用积分／独立奖励扣回 | prototype-shared/stage03/；web/manager/src/components/stage03/AccountLedger.vue | B22 |
| P02 | 退款或冲正确认时间 | 日期时间／只读 | 原缴费撤销结果／使用类中的退回已用积分／独立奖励扣回 | prototype-shared/stage03/；web/manager/src/components/stage03/AccountLedger.vue | B22 |
| P02 | 本次实际返还积分 | 整数／只读 | 原缴费撤销结果／使用类中的退回已用积分／独立奖励扣回 | prototype-shared/stage03/；web/manager/src/components/stage03/AccountLedger.vue | B22 |
| P02 | 本次奖励扣回积分 | 整数／只读 | 原缴费撤销结果／使用类中的退回已用积分／独立奖励扣回 | prototype-shared/stage03/；web/manager/src/components/stage03/AccountLedger.vue | B22 |

当前逐字段映射共170行／12组。筛选字段仅用于查询；系统值只读；编辑字段按需求条件显隐，住户及物业不能因复用组件获得平台写权限。全体明细的“全体”始终指实际授权范围。

2026-12-03的A03／B01／B04／B06／B23五行历史填写保留；2026-12-07集成五项正式复验及H01／H02通过，本轮不重开字段验收。新调整无关联号输入，历史关联号仍保留授权查询。物业提交不锁规则或获取源，成功时匹配当前有效规则及确认现金报价，实际使用依据只在成功后形成；字段定义见REQUIREMENTS P01。其他字段不因本轮范围调整重新发起人工验收。

物业B02的规则版本／停用时间与G01预计字段已澄清：新请求提交无锁定规则或来源；现金成功才匹配有效规则与业务API，历史已成功实际依据和旧未付提交历史分别保存，不以旧快照绕过新付款校核。全部字段名称和映射行保留。
