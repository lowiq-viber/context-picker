import type { ApiConfiguration, ModelInfo } from "@shared/api"
import type { ApiHandler, CommonApiHandlerOptions } from "@core/api"

/**
 * Unified API Configuration Type
 * 
 * Type alias for ApiConfiguration, used in provider modules and UI code.
 */
export type UnifiedApiConfiguration = ApiConfiguration

/**
 * UI 필드 타입 정의
 * 프로바이더별 설정 UI를 동적으로 생성하기 위한 필드 타입
 */
export type ProviderUIFieldType = 'text' | 'password' | 'number' | 'checkbox' | 'select' | 'model-select'

/**
 * UI 필드 정의 인터페이스
 * 각 프로바이더의 설정 UI를 생성하기 위한 필드 정의
 */
export interface ProviderUIField {
	/** 필드 타입 (text, password, number, checkbox, select, model-select) */
	type: ProviderUIFieldType
	
	/** UnifiedApiConfiguration의 속성 키 */
	configKey: keyof UnifiedApiConfiguration
	
	/** 사용자에게 표시될 레이블 */
	label: string
	
	/** 입력 필드의 플레이스홀더 텍스트 (선택사항) */
	placeholder?: string
	
	/** select 타입 필드의 옵션 목록 (선택사항) */
	options?: { value: string; label: string }[]
	
	/** number 타입 필드의 최소값 (선택사항) */
	min?: number
	
	/** number 타입 필드의 최대값 (선택사항) */
	max?: number
}

/**
 * 프로바이더 모듈 인터페이스
 * 각 API 프로바이더가 구현해야 하는 표준 인터페이스
 * 
 * 이 인터페이스를 통해 프로바이더별 정보를 캡슐화하고,
 * 레지스트리 패턴을 사용하여 동적으로 UI와 핸들러를 생성할 수 있습니다.
 */
export interface ProviderModule {
	/** 프로바이더 고유 식별자 (예: 'anthropic', 'openai', 'bedrock') */
	id: string
	
	/** 사용자에게 표시될 프로바이더 이름 (예: 'Anthropic', 'OpenAI', 'AWS Bedrock') */
	name: string
	
	/** 이 프로바이더가 사용하는 UnifiedApiConfiguration의 키 목록 */
	configKeys: (keyof UnifiedApiConfiguration)[]
	
	/**
	 * UI 필드 정의 생성 메서드
	 * 현재 설정을 기반으로 프로바이더별 설정 UI 필드 정의를 반환합니다.
	 * 
	 * @param config 현재 API 설정 (UnifiedApiConfiguration)
	 * @returns UI 필드 정의 배열
	 */
	createUIFields: (config: UnifiedApiConfiguration) => ProviderUIField[]
	
	/**
	 * API 핸들러 생성 메서드
	 * 설정을 기반으로 해당 프로바이더의 API 핸들러 인스턴스를 생성합니다.
	 * 
	 * @param config API 설정 (UnifiedApiConfiguration)
	 * @returns API 핸들러 인스턴스
	 */
	createHandler: (config: UnifiedApiConfiguration, context: ProviderHandlerContext) => ApiHandler
}

export interface ProviderHandlerContext {
	commonOptions: CommonApiHandlerOptions
}
