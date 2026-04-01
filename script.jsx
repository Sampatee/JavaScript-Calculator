const { StrictMode, Component } = React;
const { evaluate, round } = math;

const digitLimit = 22;
const calculatorPrecision = 12;
const operatorRegex = /[+\-/⋅]/;
const operatorAtEndRegex = /[+\-/⋅]+$/;
const digitRegex = /\d/;
const multiplicatorAtStartRegex = /^[/⋅]/;
const decimalAtEndRegex = /\.$/;

//utility functions
function getExpressionForOperator(
  currOutput,
  currExpression,
  isOperatorInOutput,
  isResultState,
  operator,
) {
  //if expression ends with decimal handle acc. to presence of operator in expression
  if (decimalAtEndRegex.test(currExpression))
    return !operatorRegex.test(currExpression)
      ? "0" + operator
      : currExpression.replace(/[+\-/⋅]+\d+\.$/, operator);

  //if no digits are present in expression append operator
  if (!digitRegex.test(currExpression)) return operator;

  if (isResultState) {
    return currOutput + operator;
  }

  if (!isOperatorInOutput || operator === "-") {
    //append "-" with other operators
    return currExpression + operator;
  }

  return currExpression.replace(operatorAtEndRegex, operator);
}

function getValuesAfterAddingNum(
  currOutput,
  currExpression,
  isOperatorInOutput,
  isResultState,
  num,
  displayLimitAlert,
) {
  //no action if appending multiple 0s in a number without decimal is attempted
  if (currOutput === "0" && num === "0") return;

  if (currOutput.length >= digitLimit) {
    displayLimitAlert(currOutput);
    return;
  }

  return {
    output:
      isOperatorInOutput || isResultState || currOutput === "0"
        ? num
        : currOutput + num,
    expression:
      operatorRegex.test(currExpression) && currOutput === "0"
        ? currExpression.replace(/0+$/, num)
        : isResultState || currOutput === "0"
          ? num
          : currExpression + num,
  };
}

function getValuesAfterAddingOperator(
  currOutput,
  currExpression,
  isOperatorInOutput,
  isResultState,
  operator,
) {
  //no actopn if output is already the current operator
  if (operator === currOutput) return;

  return {
    output: operator,
    expression: getExpressionForOperator(
      currOutput,
      currExpression,
      isOperatorInOutput,
      isResultState,
      operator,
    ),
  };
}

function getValuesAfterAddingDecimal(
  currOutput,
  currExpression,
  isOperatorInOutput,
  isResultState,
  displayLimitAlert,
) {
  //to prevent multiple decimals in a num
  if (currOutput.includes(".") && !isResultState) return;

  if (currOutput.length >= digitLimit) {
    displayLimitAlert(currOutput);
    return;
  }

  return {
    output:
      !currOutput || isOperatorInOutput || isResultState
        ? "0."
        : currOutput + ".",
    expression: isResultState
      ? "0."
      : !currOutput || isOperatorInOutput
        ? currExpression + "0."
        : currExpression + ".",
  };
}

function getCalculatedValues(currExpression, isResultState) {
  //no action if last action was to calculate
  // or expression starts with x or /
  if (isResultState || multiplicatorAtStartRegex.test(currExpression)) return;

  //change expression if ends with operator
  if (operatorAtEndRegex.test(currExpression)) {
    currExpression = currExpression.replace(operatorAtEndRegex, "");
  }

  const result = evaluate(currExpression.replaceAll("⋅", "*"));
  const resultToDisplay =
    typeof result === "number" ? round(result, calculatorPrecision) : "NAN";

  return {
    output: resultToDisplay.toString(),
    expression: decimalAtEndRegex.test(currExpression)
      ? currExpression.replace(decimalAtEndRegex, "") + `=${resultToDisplay}`
      : currExpression + `=${resultToDisplay}`,
  };
}

//components
class Display extends Component {
  constructor(props) {
    super(props);
  }

  render() {
    return (
      <div
        id={this.props.id}
        className="display"
        // style={{
        //   width: 400,
        //   height: 50,
        //   border: "1px solid black",
        //   textAlign: "right",
        //   wordBreak: "break-word",
        //   overflow: "auto",
        // }}
      >
        {this.props.output}
      </div>
    );
  }
}

class Button extends Component {
  constructor(props) {
    super(props);
  }

  render() {
    const { id, action } = this.props.btnProps;

    return (
      <button id={id} data-action={action} onClick={this.props.onBtnClick}>
        {this.props.children}
      </button>
    );
  }
}

class App extends Component {
  constructor(props) {
    super(props);
    this.state = {
      output: "",
      expression: "",
      isLimitAlertActive: false,
    };
    this.handleInput = this.handleInput.bind(this);
    this.displayLimitAlert = this.displayLimitAlert.bind(this);
    this.btns = [
      { id: "clear", text: "AC", action: "AC" },
      { id: "divide", text: "/", action: "/" },
      { id: "multiply", text: "x", action: "⋅" },

      { id: "seven", text: "7", action: "7" },
      { id: "eight", text: "8", action: "8" },
      { id: "nine", text: "9", action: "9" },
      { id: "subtract", text: "-", action: "-" },

      { id: "four", text: "4", action: "4" },
      { id: "five", text: "5", action: "5" },
      { id: "six", text: "6", action: "6" },
      { id: "add", text: "+", action: "+" },

      { id: "one", text: "1", action: "1" },
      { id: "two", text: "2", action: "2" },
      { id: "three", text: "3", action: "3" },
      { id: "equals", text: "=", action: "=" },

      { id: "zero", text: "0", action: "0" },
      { id: "decimal", text: ".", action: "." },
    ];
    this.limitTimer = null;
  }

  displayLimitAlert(currOutput) {
    this.setState((prevState) => {
      return {
        ...prevState,
        output: "DIGIT LIMIT MET",
        isLimitAlertActive: true,
      };
    });

    if (this.limitTimer) clearTimeout(this.limitTimer);

    this.limitTimer = setTimeout(() => {
      this.setState((prevState) => {
        return {
          ...prevState,
          output: currOutput,
          isLimitAlertActive: false,
        };
      });
    }, 1000);
  }

  resetCalculator() {
    if (this.limitTimer) clearTimeout(this.limitTimer);

    this.setState((prevState) => {
      return {
        ...prevState,
        output: "",
        expression: "",
        isLimitAlertActive: false,
      };
    });
  }

  handleInput(e) {
    const pressedBtnData = e.target.dataset.action;
    const currOutput = this.state.output;
    const currExpression = this.state.expression;
    const isOperatorInOutput = operatorRegex.test(currOutput);
    const isResultState = currExpression.includes("=");

    let newStateValues;

    if (pressedBtnData === "AC") {
      this.resetCalculator();
      return;
    }

    if (this.state.isLimitAlertActive) return;

    //get newValues from btn inputs
    switch (true) {
      case pressedBtnData === "=":
        newStateValues = getCalculatedValues(currExpression, isResultState);
        break;
      case pressedBtnData === ".":
        newStateValues = getValuesAfterAddingDecimal(
          currOutput,
          currExpression,
          isOperatorInOutput,
          isResultState,
          this.displayLimitAlert,
        );
        break;
      case !isNaN(Number(pressedBtnData)):
        newStateValues = getValuesAfterAddingNum(
          currOutput,
          currExpression,
          isOperatorInOutput,
          isResultState,
          pressedBtnData,
          this.displayLimitAlert,
        );
        break;
      case isNaN(Number(pressedBtnData)):
        newStateValues = getValuesAfterAddingOperator(
          currOutput,
          currExpression,
          isOperatorInOutput,
          isResultState,
          pressedBtnData,
        );
        break;
    }

    //set newValues
    if (newStateValues) {
      this.setState((prevState) => {
        return {
          ...prevState,
          output: newStateValues.output || currOutput,
          expression: newStateValues.expression || currExpression,
        };
      });
    }
  }

  render() {
    const btns = this.btns.map((btn) => {
      return (
        <Button
          key={btn.id}
          btnProps={btn}
          onBtnClick={(e) => this.handleInput(e)}
        >
          {btn.text}
        </Button>
      );
    });

    return (
      <div className="calculator">
        <div className="display-container">
          <Display id="expression-display" output={this.state.expression} />
          <Display
            id="display"
            output={this.state.output ? this.state.output : 0}
          />
        </div>
        <div className="btn-container">{btns}</div>
      </div>
    );
  }
}

ReactDOM.render(
  <StrictMode>
    <App />
  </StrictMode>,
  document.getElementById("root"),
);
