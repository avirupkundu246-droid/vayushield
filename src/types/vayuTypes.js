/**
 * @typedef {Object} HourlyPoint
 * @property {string} hour
 * @property {number} pm25
 * @property {number} aqi
 */

/**
 * @typedef {Object} CityInfo
 * @property {string} id
 * @property {string} name
 * @property {string} [country]
 * @property {string} [admin1]
 * @property {number} latitude
 * @property {number} longitude
 */

/**
 * @typedef {Object} AirQualityMetrics
 * @property {number} aqi
 * @property {number} pm25
 * @property {number} pm10
 * @property {number} no2
 * @property {number} [co]
 * @property {number} o3
 * @property {string} [timestamp]
 * @property {string} [timezone]
 * @property {string} [source]
 * @property {HourlyPoint[]} [hourly]
 */

/**
 * @typedef {Object} HouseholdProfile
 * @property {string[]} family
 * @property {string} housing
 * @property {string} commute
 * @property {string} cookingFuel
 * @property {string} budget
 */

/**
 * @typedef {Object} RoutineSlot
 * @property {string} timeBlock
 * @property {'avoid' | 'caution' | 'safe' | string} status
 * @property {string} title
 * @property {string} guidance
 * @property {string} targetGroup
 */

/**
 * @typedef {Object} IaqHack
 * @property {string} title
 * @property {string} estimatedCost
 * @property {string} effectiveness
 * @property {string[]} steps
 */

/**
 * @typedef {Object} SustainableSwap
 * @property {string} swapTitle
 * @property {string} category
 * @property {string} pm25Impact
 * @property {string} co2Impact
 * @property {string} actionDetail
 */

/**
 * @typedef {Object} ActionPlan
 * @property {string} executiveSummary
 * @property {RoutineSlot[]} dailyRoutine
 * @property {IaqHack[]} iaqHacks
 * @property {SustainableSwap[]} sustainableAlternatives
 */

/**
 * @typedef {Object} PlanMeta
 * @property {'live' | 'demo' | string} mode
 * @property {string} modelUsed
 */

/**
 * @typedef {Object} TrackerSummary
 * @property {number} totalTasks
 * @property {number} completedTasks
 * @property {number} completedPlanCount
 * @property {number} totalPlanTasks
 * @property {number} readinessPct
 * @property {string} nextAction
 */

export {};
