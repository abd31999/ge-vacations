import XCTest
@testable import Runner

final class RunnerTests: XCTestCase {
  func testNoLocalEngine() {
    XCTAssertNil(Bundle.main.url(forResource: "LocalEngine", withExtension: "txt"))
  }
}
